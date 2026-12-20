-- Ticket 17: a User can send several prices from one receipt, with a photo of
-- the receipt as evidence. Each line becomes its own price submission.
-- Apply with the Supabase CLI (see bundle/decisions/supabase-cli-migrations.md).
-- Existing rows are not changed: every existing submission simply has no receipt.
--
-- Rules (from the ticket and bundle/decisions/receipt-images-privacy.md):
-- - Photos are private: only the submitter and Admins can read them.
-- - Each line is approved or rejected on its own, with the functions from
--   tickets 14 and 15. They do not change.
-- - The photo is deleted once every line is decided; the data stays.
--
-- Supabase does not allow deleting a photo with SQL (the file would stay
-- behind), so the Admin's browser deletes it through the Storage API. The
-- rules below decide WHEN that is allowed.

-- 1. Receipt submissions: one row per receipt.
--    image_path is the photo's place in the bucket, "<user id>/<name>.jpg".
--    It becomes empty once the photo is deleted.
create table public.receipt_submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  store_id text not null references public.stores (id),
  receipt_date date not null,
  image_path text unique,
  created_at timestamptz not null default now()
);

create index receipt_submissions_user_id_idx on public.receipt_submissions (user_id);
create index receipt_submissions_store_id_idx on public.receipt_submissions (store_id);

-- 2. A price submission can belong to a receipt (empty = sent without one).
--    Deleting an account deletes its receipts and submissions together.
alter table public.price_submissions
  add column receipt_id bigint references public.receipt_submissions (id) on delete cascade;

create index price_submissions_receipt_id_idx on public.price_submissions (receipt_id);

-- 3. The private bucket: only JPEG photos of at most 2 MB (the app shrinks
--    them before uploading).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 2097152, array['image/jpeg']);

-- 4. Who may do what with the photos. Storage refuses everything that no
--    policy allows, so Guests can do nothing.
--    (storage.foldername(name))[1] is the first folder of the path: the user id.
create policy "Users upload receipt photos to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users read their own receipt photos, Admins read all"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

-- The photo of a saved receipt: only Admins, and only when no line is waiting.
create policy "Admins delete photos of finished receipts"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'receipts'
    and (select private.is_admin())
    and exists (
      select 1 from public.receipt_submissions r where r.image_path = objects.name
    )
    and not exists (
      select 1
      from public.receipt_submissions r
      join public.price_submissions s on s.receipt_id = r.id
      where r.image_path = objects.name and s.status = 'pending'
    )
  );

-- A photo without a receipt: saving failed after the upload, or the account
-- was deleted. The User may delete their own right away. An Admin waits one
-- day, so a photo that is being sent right now is never deleted.
create policy "Photos without a receipt can be deleted"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or ((select private.is_admin()) and created_at < now() - interval '1 day')
    )
    and not exists (
      select 1 from public.receipt_submissions r where r.image_path = objects.name
    )
  );

-- 5. Security (RLS) for receipt_submissions.
alter table public.receipt_submissions enable row level security;
revoke all on table public.receipt_submissions from anon, authenticated, service_role;

grant select on table public.receipt_submissions to authenticated;
-- user_id is never sent by the app: it always comes from the login.
grant insert (store_id, receipt_date, image_path) on table public.receipt_submissions to authenticated;
grant update (image_path) on table public.receipt_submissions to authenticated;

create policy "Users read their own receipts, Admins read all"
  on public.receipt_submissions for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "Users add receipts for themselves"
  on public.receipt_submissions for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and receipt_date <= current_date + 1 -- not in the future (+1: UTC, see ticket 14)
    -- the photo is in the User's own folder and really was uploaded
    and (storage.foldername(image_path))[1] = (select auth.uid())::text
    and exists (
      select 1 from storage.objects o
      where o.bucket_id = 'receipts' and o.name = receipt_submissions.image_path
    )
  );

-- The only possible change: an Admin empties image_path, after the photo is
-- really gone. So a photo can never be forgotten in the bucket.
create policy "Admins clear the path of a deleted photo"
  on public.receipt_submissions for update
  to authenticated
  using (
    (select private.is_admin())
    and not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'receipts' and o.name = receipt_submissions.image_path
    )
  )
  with check ((select private.is_admin()) and image_path is null);

-- 6. Users may now send receipt_id too. The insert rule from ticket 14 stays
--    the same, plus the part marked "ticket 17": the receipt must be the
--    User's own, with the same Store and date, and still have its photo.
grant insert (receipt_id) on table public.price_submissions to authenticated;

alter policy "Users submit prices for themselves"
  on public.price_submissions
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
    and seen_on <= current_date + 1
    and not exists (
      select 1
      from public.listings l
      join public.prices p on p.listing_id = l.id
      where l.store_id = price_submissions.store_id
        and l.product_id = price_submissions.product_id
        and p.source = 'scraper'
    )
    -- ticket 17
    and (
      receipt_id is null
      or exists (
        select 1
        from public.receipt_submissions r
        where r.id = price_submissions.receipt_id
          and r.user_id = (select auth.uid())
          and r.store_id = price_submissions.store_id
          and r.receipt_date = price_submissions.seen_on
          and r.image_path is not null
      )
    )
  );

-- 7. Save a receipt and all its lines in one step: if one line is refused,
--    nothing is saved (a function runs as one transaction). The photo must be
--    uploaded first.
--    items is a list, one entry per line. An existing Product:
--      {"product_id": 7, "price": 1.89}
--    or a new one (new_barcode is optional):
--      {"new_name": "...", "new_brand": "...", "new_category": "...",
--       "new_size": 0.5, "new_unit": "l", "price": 1.89}
--    security invoker: it runs with the User's own rights, so every rule
--    above and in tickets 14 and 15 still applies. Returns the receipt's id.
create function public.submit_receipt(
  target_store text,
  bought_on date,
  photo_path text,
  items jsonb
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_receipt_id bigint;
begin
  -- "is distinct from" also catches an empty (null) value
  if jsonb_typeof(items) is distinct from 'array' then
    raise exception 'The receipt lines must be a list.';
  end if;
  if jsonb_array_length(items) not between 1 and 100 then
    raise exception 'A receipt needs between 1 and 100 lines.';
  end if;

  -- Only one submitted price per Store, Product and day can be approved.
  if exists (
    select 1
    from jsonb_array_elements(items) as x
    where x ->> 'product_id' is not null
    group by x ->> 'product_id'
    having count(*) > 1
  ) then
    raise exception 'The same product is on this receipt twice. Send it only once.';
  end if;

  insert into public.receipt_submissions (store_id, receipt_date, image_path)
  values (target_store, bought_on, photo_path)
  returning id into v_receipt_id;

  insert into public.price_submissions (
    receipt_id, store_id, seen_on, price, product_id,
    new_name, new_brand, new_category, new_size, new_unit, new_barcode
  )
  select
    v_receipt_id, target_store, bought_on, x.price, x.product_id,
    btrim(x.new_name), btrim(x.new_brand), x.new_category, x.new_size, x.new_unit, x.new_barcode
  from jsonb_to_recordset(items) as x(
    price numeric, product_id bigint,
    new_name text, new_brand text, new_category text, new_size numeric, new_unit text, new_barcode text
  );

  return v_receipt_id;
end;
$$;

-- 8. The photos an Admin's browser may delete now: those of finished
--    receipts, and those without a receipt for more than a day. The app asks
--    for this list whenever an Admin opens the review page, so a photo whose
--    deletion failed earlier is found again.
--    receipt_id is empty for a photo without a receipt.
--    A receipt whose photo is already gone is listed too, so its path can
--    still be emptied.
create function public.receipt_photos_to_delete()
returns table (receipt_id bigint, photo_path text)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Only Admins can clean up receipt photos.' using errcode = '42501';
  end if;

  return query
    select r.id, r.image_path
    from public.receipt_submissions r
    where r.image_path is not null
      and not exists (
        select 1 from public.price_submissions s
        where s.receipt_id = r.id and s.status = 'pending'
      )
    union all
    select null::bigint, o.name
    from storage.objects o
    where o.bucket_id = 'receipts'
      and o.created_at < now() - interval '1 day'
      and not exists (
        select 1 from public.receipt_submissions r where r.image_path = o.name
      );
end;
$$;

-- Functions are callable by everyone by default: allow logged-in users only.
revoke execute on function public.submit_receipt(text, date, text, jsonb) from public, anon;
grant execute on function public.submit_receipt(text, date, text, jsonb) to authenticated;
revoke execute on function public.receipt_photos_to_delete() from public, anon;
grant execute on function public.receipt_photos_to_delete() to authenticated;
