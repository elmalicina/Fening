-- Remove the Konzum Store (user decision, 2026-12-23): the team will not use it.
-- Konzum never had a scraper; it only had test prices sent by Users.
-- Checked read-only before writing this: 3 Listings (from approved
-- submissions), 3 Prices, 8 submissions, 2 receipts (photos already deleted),
-- no receipt aliases, no match decisions, and 2 Products sold only at Konzum.
-- Everything is deleted in the order the foreign keys need. It cannot be undone.

-- A receipt photo cannot be deleted with SQL (only through Storage). There
-- were none, but stop here if one appeared since, so no photo is left behind.
do $$
begin
  if exists (
    select 1
    from storage.objects o
    join public.receipt_submissions r on o.bucket_id = 'receipts' and o.name = r.image_path
    where r.store_id = 'konzum'
  ) then
    raise exception 'A Konzum receipt photo is still in Storage. Delete it first, then run this again.';
  end if;
end $$;

-- The Products sold only at Konzum, remembered before their Listings go
create temporary table konzum_only_products on commit drop as
select p.id
from public.products p
where exists (select 1 from public.listings l where l.product_id = p.id and l.store_id = 'konzum')
  and not exists (select 1 from public.listings l where l.product_id = p.id and l.store_id <> 'konzum');

-- 1. Submissions (receipt lines included), then the receipts themselves
delete from public.price_submissions where store_id = 'konzum';
delete from public.receipt_submissions where store_id = 'konzum';
delete from public.receipt_aliases where store_id = 'konzum';

-- 2. Prices, match history and Listings of Konzum
delete from public.prices
where listing_id in (select id from public.listings where store_id = 'konzum');

delete from public.match_review_items
where listing_a in (select id from public.listings where store_id = 'konzum')
   or listing_b in (select id from public.listings where store_id = 'konzum');

delete from public.match_decisions
where listing_a in (select id from public.listings where store_id = 'konzum')
   or listing_b in (select id from public.listings where store_id = 'konzum');

delete from public.listings where store_id = 'konzum';

-- 3. Products that now have no Store at all, unless something still uses them
delete from public.products p
where p.id in (select id from konzum_only_products)
  and not exists (select 1 from public.listings l where l.product_id = p.id)
  and not exists (select 1 from public.price_submissions s where s.product_id = p.id)
  and not exists (select 1 from public.shopping_list_items i where i.product_id = p.id);

-- 4. The Store itself
delete from public.stores where id = 'konzum';
