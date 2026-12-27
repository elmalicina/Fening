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

create temporary table konzum_only_products on commit drop as
select p.id
from public.products p
where exists (select 1 from public.listings l where l.product_id = p.id and l.store_id = 'konzum')
  and not exists (select 1 from public.listings l where l.product_id = p.id and l.store_id <> 'konzum');

delete from public.price_submissions where store_id = 'konzum';
delete from public.receipt_submissions where store_id = 'konzum';
delete from public.receipt_aliases where store_id = 'konzum';

delete from public.prices
where listing_id in (select id from public.listings where store_id = 'konzum');

delete from public.match_review_items
where listing_a in (select id from public.listings where store_id = 'konzum')
   or listing_b in (select id from public.listings where store_id = 'konzum');

delete from public.match_decisions
where listing_a in (select id from public.listings where store_id = 'konzum')
   or listing_b in (select id from public.listings where store_id = 'konzum');

delete from public.listings where store_id = 'konzum';

delete from public.products p
where p.id in (select id from konzum_only_products)
  and not exists (select 1 from public.listings l where l.product_id = p.id)
  and not exists (select 1 from public.price_submissions s where s.product_id = p.id)
  and not exists (select 1 from public.shopping_list_items i where i.product_id = p.id);

delete from public.stores where id = 'konzum';
