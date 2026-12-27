alter table public.listings
  add column origin text not null default 'scraper'
    check (origin in ('scraper', 'submission', 'admin'));

create table public.price_submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id bigint not null references public.products (id),
  store_id text not null references public.stores (id),
  price numeric(10, 2) not null check (price > 0 and price < 10000),
  seen_on date not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  price_id bigint references public.prices (id),
  created_at timestamptz not null default now(),
  check ((status = 'pending') = (reviewed_at is null)),
  check (price_id is null or status = 'approved')
);

create index price_submissions_user_id_idx on public.price_submissions (user_id);
create index price_submissions_product_store_idx on public.price_submissions (product_id, store_id);
create index price_submissions_store_id_idx on public.price_submissions (store_id);
create index price_submissions_reviewed_by_idx on public.price_submissions (reviewed_by);
create index price_submissions_price_id_idx on public.price_submissions (price_id);
create index price_submissions_pending_idx on public.price_submissions (created_at)
  where status = 'pending';

alter table public.price_submissions enable row level security;

revoke all on table public.price_submissions from anon, authenticated, service_role;

grant select on table public.price_submissions to authenticated;
grant insert (product_id, store_id, price, seen_on) on table public.price_submissions to authenticated;
grant update (status, reviewed_by, reviewed_at, price_id) on table public.price_submissions to authenticated;

create policy "Users read their own submissions, Admins read all"
  on public.price_submissions for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "Users submit prices for themselves"
  on public.price_submissions for insert
  to authenticated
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
  );

create policy "Admins review pending submissions"
  on public.price_submissions for update
  to authenticated
  using ((select private.is_admin()) and status = 'pending')
  with check ((select private.is_admin()) and status in ('approved', 'rejected'));

grant insert (store_id, external_id, name, product_id, last_checked_at, origin)
  on table public.listings to authenticated;
grant insert (listing_id, price, source, observed_at)
  on table public.prices to authenticated;

create policy "Admins add listings for submitted prices"
  on public.listings for insert
  to authenticated
  with check ((select private.is_admin()) and origin = 'submission');

create policy "Admins add approved submitted prices"
  on public.prices for insert
  to authenticated
  with check ((select private.is_admin()) and source = 'submission');

create function public.review_submission(submission_id bigint, approve boolean)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  s public.price_submissions;
  v_listing_id bigint;
  v_price_id bigint;
begin
  if not (select private.is_admin()) then
    raise exception 'Only Admins can review submissions.' using errcode = '42501';
  end if;

  select * into s
  from public.price_submissions
  where id = submission_id and status = 'pending'
  for update;
  if not found then
    raise exception 'This submission was already reviewed or does not exist.';
  end if;

  if not approve then
    update public.price_submissions
    set status = 'rejected', reviewed_by = (select auth.uid()), reviewed_at = now()
    where id = submission_id;
    return 'rejected';
  end if;

  if exists (
    select 1
    from public.listings l
    join public.prices p on p.listing_id = l.id
    where l.store_id = s.store_id and l.product_id = s.product_id and p.source = 'scraper'
  ) then
    raise exception 'This store now has an online price for this product. Reject the submission.';
  end if;

  select id into v_listing_id
  from public.listings
  where store_id = s.store_id and product_id = s.product_id and origin = 'submission'
  order by id
  limit 1;

  if v_listing_id is null then
    insert into public.listings (store_id, external_id, name, product_id, last_checked_at, origin)
    select s.store_id, 'fening-product-' || s.product_id, p.name, s.product_id, now(), 'submission'
    from public.products p
    where p.id = s.product_id
    returning id into v_listing_id;
  end if;

  begin
    insert into public.prices (listing_id, price, source, observed_at)
    values (v_listing_id, s.price, 'submission', s.seen_on::timestamptz)
    returning id into v_price_id;
  exception when unique_violation then
    raise exception 'A submitted price for this store and day was already approved. Reject this one.';
  end;

  update public.price_submissions
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now(), price_id = v_price_id
  where id = submission_id;
  return 'approved';
end;
$$;

revoke execute on function public.review_submission(bigint, boolean) from public, anon;
grant execute on function public.review_submission(bigint, boolean) to authenticated;
