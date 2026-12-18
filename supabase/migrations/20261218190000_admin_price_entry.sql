-- Ticket 16: an Admin enters or corrects a price directly for a Product at a
-- Store, without the submission queue (for example Konzum, which has no
-- scraper). The price is shown in comparisons right away.
-- Apply with the Supabase CLI (see bundle/decisions/supabase-cli-migrations.md).
-- No table is created and no existing row is changed.
--
-- Rules (from the ticket):
-- - Only Admins can enter prices directly.
-- - Entry is refused when the Store has a scraped price for the Product.
-- - The Price is saved with source 'admin'; a Listing is created if the Store
--   had none for the Product.
--
-- One Store and Product share one hand-made Listing: approved User prices
-- (tickets 14 and 15) and Admin prices go on the same Listing, so the newest
-- price wins. That is why the two review functions are replaced below.

-- 1. Admins may add a Listing with origin 'admin' and a Price with source
--    'admin'. The column rights (grants) already exist from ticket 14.
--    Users and Guests still cannot write either table.
create policy "Admins add listings for their own prices"
  on public.listings for insert
  to authenticated
  with check ((select private.is_admin()) and origin = 'admin');

create policy "Admins add their own prices"
  on public.prices for insert
  to authenticated
  with check ((select private.is_admin()) and source = 'admin');

-- 2. Enter one price, all in one step: if anything fails, nothing is saved
--    (a function runs as one transaction).
--    security invoker: it runs with the caller's own rights, so the RLS rules
--    above still apply. A non-Admin is refused twice: by the check at the
--    start and by the policies.
--    The Price counts from now: a correction is simply a newer Price, and
--    the newest one is shown. Returns the id of the new Price.
--    The parameter names differ from the column names on purpose, so the
--    queries inside cannot mix them up.
create function public.admin_set_price(target_product bigint, target_store text, new_price numeric)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_listing_id bigint;
  v_price_id bigint;
begin
  if not (select private.is_admin()) then
    raise exception 'Only Admins can enter prices.' using errcode = '42501';
  end if;

  -- The same limits as a User's submitted price.
  if new_price is null or new_price <= 0 or new_price >= 10000 then
    raise exception 'The price must be more than 0 and less than 10000 KM.';
  end if;
  if new_price <> round(new_price, 2) then
    raise exception 'The price can have at most 2 decimals.';
  end if;

  perform 1 from public.products where id = target_product;
  if not found then
    raise exception 'This product does not exist.';
  end if;
  perform 1 from public.stores where id = target_store;
  if not found then
    raise exception 'This store does not exist.';
  end if;

  -- A scraped price wins.
  if exists (
    select 1
    from public.listings l
    join public.prices p on p.listing_id = l.id
    where l.store_id = target_store and l.product_id = target_product and p.source = 'scraper'
  ) then
    raise exception 'This store has an online price for this product. It cannot be entered by hand.';
  end if;

  -- Reuse this Store's hand-made Listing for the Product, or create one.
  select id into v_listing_id
  from public.listings
  where store_id = target_store and product_id = target_product and origin <> 'scraper'
  order by id
  limit 1;

  if v_listing_id is null then
    insert into public.listings (store_id, external_id, name, product_id, last_checked_at, origin)
    select target_store, 'fening-product-' || p.id, p.name, p.id, now(), 'admin'
    from public.products p
    where p.id = target_product
    returning id into v_listing_id;
  end if;

  insert into public.prices (listing_id, price, source, observed_at)
  values (v_listing_id, new_price, 'admin', now())
  returning id into v_price_id;
  return v_price_id;
end;
$$;

-- Functions are callable by everyone by default: allow logged-in users only.
revoke execute on function public.admin_set_price(bigint, text, numeric) from public, anon;
grant execute on function public.admin_set_price(bigint, text, numeric) to authenticated;

-- 3. review_submission() (tickets 14 and 15): the same as before, except the
--    line marked "ticket 16". It used to look only for a Listing with origin
--    'submission'; now it also reuses an Admin's Listing. Otherwise approving
--    a price after an Admin entered one would try to add a second Listing
--    with the same external_id and fail.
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

  -- Reuse this Store's hand-made Listing for the Product, or create one.
  select id into v_listing_id
  from public.listings
  where store_id = s.store_id and product_id = s.product_id
    and origin <> 'scraper' -- ticket 16: was origin = 'submission'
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

-- 4. review_new_product() (ticket 15): the same as before, except the line
--    marked "ticket 16", for the same reason as above.
create or replace function public.review_new_product(submission_id bigint, link_to bigint default null)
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

    -- Reuse this Store's hand-made Listing for the Product, if there is one.
    select id into v_listing_id
    from public.listings
    where store_id = s.store_id and product_id = v_product_id
      and origin <> 'scraper' -- ticket 16: was origin = 'submission'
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
