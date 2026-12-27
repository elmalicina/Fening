alter table public.price_submissions
  alter column product_id drop not null,
  add column new_name text,
  add column new_brand text,
  add column new_category text,
  add column new_size numeric(10, 3),
  add column new_unit text,
  add column new_barcode text,
  add constraint price_submissions_new_name_check
    check (new_name is null or length(btrim(new_name)) between 1 and 120),
  add constraint price_submissions_new_brand_check
    check (new_brand is null or length(btrim(new_brand)) between 1 and 60),
  add constraint price_submissions_new_category_check
    check (new_category is null or new_category in (
      'mlijeko', 'jogurt', 'jaja', 'hljeb', 'brasno', 'secer', 'so', 'ulje',
      'riza', 'tjestenina', 'kafa', 'maslac', 'voda', 'ostalo')),
  add constraint price_submissions_new_size_check
    check (new_size is null or (new_size > 0 and new_size < 100000)),
  add constraint price_submissions_new_unit_check
    check (new_unit is null or new_unit in ('g', 'kg', 'ml', 'l', 'kom')),
  add constraint price_submissions_new_barcode_check
    check (new_barcode is null or new_barcode ~ '^([0-9]{8}|[0-9]{12,14})$'),
  add constraint price_submissions_kind_check
    check (
      (new_name is null and new_brand is null and new_category is null
        and new_size is null and new_unit is null and new_barcode is null
        and product_id is not null)
      or
      (new_name is not null and new_brand is not null and new_category is not null
        and new_size is not null and new_unit is not null)
    ),
  add constraint price_submissions_new_product_link_check
    check (new_name is null or product_id is null or status = 'approved');

grant insert (new_name, new_brand, new_category, new_size, new_unit, new_barcode)
  on table public.price_submissions to authenticated;

grant update (product_id) on table public.price_submissions to authenticated;

grant insert (name, brand, category, variant_key, attrs, size_label, barcode)
  on table public.products to authenticated;

create policy "Admins add products for approved submissions"
  on public.products for insert
  to authenticated
  with check ((select private.is_admin()));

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

  if s.new_name is not null then
    raise exception 'This is a new product. Create it or link it to an existing product.';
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
    if s.new_barcode is not null and exists (
      select 1 from public.products where barcode = s.new_barcode
    ) then
      raise exception 'A product with this barcode already exists. Link to it instead.';
    end if;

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
    select id into v_product_id from public.products where id = link_to;
    if not found then
      raise exception 'The product to link to does not exist.';
    end if;

    if exists (
      select 1
      from public.listings l
      join public.prices p on p.listing_id = l.id
      where l.store_id = s.store_id and l.product_id = v_product_id and p.source = 'scraper'
    ) then
      raise exception 'This store has an online price for that product. Reject the submission.';
    end if;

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

revoke execute on function public.review_new_product(bigint, bigint) from public, anon;
grant execute on function public.review_new_product(bigint, bigint) to authenticated;
