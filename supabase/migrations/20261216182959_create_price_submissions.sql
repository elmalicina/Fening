-- Ticket 14: Users submit a price for an existing Product; an Admin approves
-- or rejects it. Apply with the Supabase CLI (see
-- bundle/decisions/supabase-cli-migrations.md). Existing rows are not changed;
-- existing tables only get one new column (listings.origin) and new rights
-- for Admins.
--
-- Rules (from the spec):
-- - Nothing a User submits reaches public data until an Admin approves it.
-- - A scraped price wins: no submissions for a Store that already has a
--   scraped price for that Product.
-- - Users read only their own submissions; only Admins approve or reject;
--   Users never write Prices.

-- 1. Where a Listing comes from. Every existing Listing came from the scraper.
--    The match command reads only 'scraper' Listings, so it never moves a
--    Listing that an approval created to another Product.
--    ('admin' is for ticket 16, Admin price entry.)
alter table public.listings
  add column origin text not null default 'scraper'
    check (origin in ('scraper', 'submission', 'admin'));

-- 2. Price submissions: one price a User saw for one Product at one Store.
--    user_id is filled in from the login (auth.uid()), so the app never sends
--    it. Deleting an account deletes its submissions; approved Prices stay.
create table public.price_submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id bigint not null references public.products (id),
  store_id text not null references public.stores (id),
  price numeric(10, 2) not null check (price > 0 and price < 10000), -- KM
  seen_on date not null,                                             -- the day the User saw it
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  price_id bigint references public.prices (id),                     -- the Price an approval created
  created_at timestamptz not null default now(),
  -- a pending submission has no review date; a decided one always has one
  check ((status = 'pending') = (reviewed_at is null)),
  -- only an approved submission points to a Price
  check (price_id is null or status = 'approved')
);

-- Indexes for the foreign keys (Postgres does not add them itself) and for
-- the Admin queue, which reads only pending rows, oldest first.
create index price_submissions_user_id_idx on public.price_submissions (user_id);
create index price_submissions_product_store_idx on public.price_submissions (product_id, store_id);
create index price_submissions_store_id_idx on public.price_submissions (store_id);
create index price_submissions_reviewed_by_idx on public.price_submissions (reviewed_by);
create index price_submissions_price_id_idx on public.price_submissions (price_id);
create index price_submissions_pending_idx on public.price_submissions (created_at)
  where status = 'pending';

-- 3. Security (RLS) for price_submissions.
alter table public.price_submissions enable row level security;

-- Start from no rights, then give logged-in users only what they need.
-- Guests (anon) get nothing.
revoke all on table public.price_submissions from anon, authenticated, service_role;

grant select on table public.price_submissions to authenticated;
-- Column grants: a User can only send these four values. user_id, status
-- and the review columns always take their defaults on insert.
grant insert (product_id, store_id, price, seen_on) on table public.price_submissions to authenticated;
-- Only the review columns can ever change (and the policy below allows it
-- for Admins only).
grant update (status, reviewed_by, reviewed_at, price_id) on table public.price_submissions to authenticated;

-- (select ...) around a function makes Postgres work it out once per query
-- instead of once per row.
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
    -- not in the future. +1 day: the database runs on UTC time, and just after
    -- midnight in Sarajevo it is still the day before in UTC.
    and seen_on <= current_date + 1
    -- a scraped price wins: no submission if this Store has one for this Product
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

-- 4. New rights for Admins on listings and prices, used only by
--    review_submission() below (it runs with the Admin's own rights).
--    Users and Guests still cannot write either table.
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

-- 5. Approve or reject one submission, all in one step: if anything fails,
--    nothing is saved (a function runs as one transaction).
--    security invoker: it runs with the caller's own rights, so the RLS rules
--    above still apply. A non-Admin calling it is refused twice: by the check
--    at the start and by the policies.
--    Returns the new status: 'approved' or 'rejected'.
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

  -- "for update" locks the row, so two Admins cannot decide it at the same time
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

  -- The scraper may have found a price since the User submitted: it wins.
  if exists (
    select 1
    from public.listings l
    join public.prices p on p.listing_id = l.id
    where l.store_id = s.store_id and l.product_id = s.product_id and p.source = 'scraper'
  ) then
    raise exception 'This store now has an online price for this product. Reject the submission.';
  end if;

  -- Reuse this Store's submission Listing for the Product, or create one.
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

  -- The Price counts from the day the User saw it.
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

-- Functions are callable by everyone by default: allow logged-in users only.
revoke execute on function public.review_submission(bigint, boolean) from public, anon;
grant execute on function public.review_submission(bigint, boolean) to authenticated;
