-- Ticket 15: Users submit a Product that is not in Fening yet; an Admin
-- creates it as a new Product or links it to an existing one.
-- Apply with the Supabase CLI (see bundle/decisions/supabase-cli-migrations.md).
-- Existing rows are not changed: every existing submission is for an
-- existing Product and stays valid.
--
-- Rules (from the spec):
-- - Nothing a User submits reaches public data until an Admin approves it.
-- - Approving a new Product either creates it or links it to an existing one,
--   so duplicates are avoided.
-- - A rejected submission changes no public data.
-- - A scraped price wins: linking is refused if that Store already has a
--   scraped price for the chosen Product.

-- 1. price_submissions can now also hold a new Product.
--    Existing Product: product_id is set, the new_ columns are empty.
--    New Product: the new_ columns are filled, product_id stays empty until
--    an Admin approves; then it points to the created or linked Product.
alter table public.price_submissions
  alter column product_id drop not null,
  add column new_name text,
  add column new_brand text,
  add column new_category text,
  add column new_size numeric(10, 3),  -- e.g. 1, 0.5, 400
  add column new_unit text,            -- g, kg, ml, l or kom (pieces)
  add column new_barcode text,         -- optional, from the package
  -- Text must not be empty or only spaces, and not too long.
  add constraint price_submissions_new_name_check
    check (new_name is null or length(btrim(new_name)) between 1 and 120),
  add constraint price_submissions_new_brand_check
    check (new_brand is null or length(btrim(new_brand)) between 1 and 60),
  -- The same category ids as src/lib/categories.ts.
  add constraint price_submissions_new_category_check
    check (new_category is null or new_category in (
      'mlijeko', 'jogurt', 'jaja', 'hljeb', 'brasno', 'secer', 'so', 'ulje',
      'riza', 'tjestenina', 'kafa', 'maslac', 'voda', 'ostalo')),
  add constraint price_submissions_new_size_check
    check (new_size is null or (new_size > 0 and new_size < 100000)),
  add constraint price_submissions_new_unit_check
    check (new_unit is null or new_unit in ('g', 'kg', 'ml', 'l', 'kom')),
  -- Only digits, 8, 12, 13 or 14 of them. The check digit is checked in the
  -- app (scrapers/lib/barcode.ts) before sending, and the Admin sees it.
  add constraint price_submissions_new_barcode_check
    check (new_barcode is null or new_barcode ~ '^([0-9]{8}|[0-9]{12,14})$'),
  -- A submission is either for an existing Product or for a new one:
  --   existing: product_id set, no new_ values at all
  --   new:      name, brand, category, size and unit all set (barcode optional)
  add constraint price_submissions_kind_check
    check (
      (new_name is null and new_brand is null and new_category is null
        and new_size is null and new_unit is null and new_barcode is null
        and product_id is not null)
      or
      (new_name is not null and new_brand is not null and new_category is not null
        and new_size is not null and new_unit is not null)
    ),
  -- A new-Product submission gets its product_id only when it is approved.
  add constraint price_submissions_new_product_link_check
    check (new_name is null or product_id is null or status = 'approved');

-- 2. Rights for Users: they may now also send the new_ values. The existing
--    insert policy ("Users submit prices for themselves") still applies:
--    only for themselves, status pending, date not in the future.
grant insert (new_name, new_brand, new_category, new_size, new_unit, new_barcode)
  on table public.price_submissions to authenticated;

-- An approval fills in product_id of a new-Product submission. The existing
-- update policy lets only Admins change pending submissions.
grant update (product_id) on table public.price_submissions to authenticated;

-- 3. Admins may add Products, used only by review_new_product() below.
--    Users and Guests still cannot write Products.
grant insert (name, brand, category, variant_key, attrs, size_label, barcode)
  on table public.products to authenticated;

create policy "Admins add products for approved submissions"
  on public.products for insert
  to authenticated
  with check ((select private.is_admin()));

-- 4. review_submission() (ticket 14) must not approve a new-Product
--    submission: that needs create or link. Rejecting still works for both.
--    Same as before, plus the check marked "ticket 15".
create or replace function public.review_submission(submission_id bigint, approve boolean)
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

  -- ticket 15: a new Product is approved with review_new_product()
  if s.new_name is not null then
    raise exception 'This is a new product. Create it or link it to an existing product.';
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

-- 5. Approve a new-Product submission, all in one step: if anything fails,
--    nothing is saved (a function runs as one transaction).
--      link_to empty: create a new Product from the User's values
--      link_to set:   use that existing Product (avoids a duplicate)
--    Either way it adds a Listing for the Store (if there is none) and the
--    Price. Rejecting is done with review_submission(id, false).
--    security invoker: it runs with the caller's own rights, so the RLS rules
--    above still apply. Returns the id of the created or linked Product.
create function public.review_new_product(submission_id bigint, link_to bigint default null)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  s public.price_submissions;
  v_product_id bigint;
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
  if s.new_name is null then
    raise exception 'This submission is for an existing product. Approve it with review_submission.';
  end if;

  if link_to is null then
    -- Create: a Product with the same barcode would be a duplicate.
    if s.new_barcode is not null and exists (
      select 1 from public.products where barcode = s.new_barcode
    ) then
      raise exception 'A product with this barcode already exists. Link to it instead.';
    end if;

    -- No variant attributes yet, so the comparison group is the category.
    -- trim_scale drops extra zeros: 0.500 becomes '0.5', so the label is '0.5 l'.
    insert into public.products (name, brand, category, variant_key, attrs, size_label, barcode)
    values (
      btrim(s.new_name),
      btrim(s.new_brand),
      s.new_category,
      s.new_category,
      '{}'::jsonb,
      trim_scale(s.new_size)::text || ' ' || s.new_unit,
      s.new_barcode
    )
    returning id into v_product_id;
  else
    -- Link: the chosen Product must exist.
    select id into v_product_id from public.products where id = link_to;
    if not found then
      raise exception 'The product to link to does not exist.';
    end if;

    -- A scraped price wins.
    if exists (
      select 1
      from public.listings l
      join public.prices p on p.listing_id = l.id
      where l.store_id = s.store_id and l.product_id = v_product_id and p.source = 'scraper'
    ) then
      raise exception 'This store has an online price for that product. Reject the submission.';
    end if;

    -- Reuse this Store's submission Listing for the Product, if there is one.
    select id into v_listing_id
    from public.listings
    where store_id = s.store_id and product_id = v_product_id and origin = 'submission'
    order by id
    limit 1;
  end if;

  if v_listing_id is null then
    insert into public.listings (store_id, external_id, name, product_id, last_checked_at, origin)
    select s.store_id, 'fening-product-' || v_product_id, p.name, v_product_id, now(), 'submission'
    from public.products p
    where p.id = v_product_id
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
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now(),
      product_id = v_product_id, price_id = v_price_id
  where id = submission_id;
  return v_product_id;
end;
$$;

-- Functions are callable by everyone by default: allow logged-in users only.
revoke execute on function public.review_new_product(bigint, bigint) from public, anon;
grant execute on function public.review_new_product(bigint, bigint) to authenticated;
