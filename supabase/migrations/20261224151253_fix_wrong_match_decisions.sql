-- Correct five match decisions that were saved as "same" by mistake in the
-- Admin area (2026-12-18 and 2026-12-21). They put different products, such as
-- white and brown rice, into one Product, so Compare could show the wrong price.
--
-- The app cannot change a saved decision, so it is done here. The pairs become
-- "not_same" instead of being deleted: then the matcher never offers them again.
-- No Listing, Price or Product is deleted.
--
-- Listings are found by Store and the Store's own product number.
-- AFTER this migration run `npm run match`: it moves the Listings apart.

with wrong_pairs (tropic_id, amko_id, reason) as (
  values
    ('200699', '115787', 'Tak rice 800 g: brown is not white'),
    ('200001', '115803', 'Facile rice 1 kg: parboiled is not plain long grain'),
    ('199915', '119152', 'Barilla 500 g: mini pipe rigate is not pipe rigate'),
    ('251463', '119144', 'Barilla 500 g: mini penne is not mini pipe'),
    ('193461', '108563', 'Dukat yogurt 3.2% 180 g: set (cvrsti) is not plain')
)
update public.match_decisions d
set decision = 'not_same',
    decided_by = null, -- not the Admin's own decision any more
    decided_at = now(),
    note = 'Corrected on 2026-12-24. ' || w.reason
from wrong_pairs w
join public.listings t on t.store_id = 'tropic' and t.external_id = w.tropic_id
join public.listings a on a.store_id = 'amko' and a.external_id = w.amko_id
where d.listing_a = least(t.id, a.id)
  and d.listing_b = greatest(t.id, a.id)
  and d.decision = 'same';
