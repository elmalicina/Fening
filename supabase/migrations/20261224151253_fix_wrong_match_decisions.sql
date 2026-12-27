with wrong_pairs (tropic_id, amko_id, reason) as (
  values
    ('195152', '115787', 'Tak rice 800 g: Tropic is white (yellow bag), Amko is semi-cooked (blue bag)'),
    ('199915', '119144', 'Barilla 500 g: Tropic picture is pipe rigate no. 91, Amko is mini pipe rigate'),
    ('251463', '119144', 'Barilla 500 g: mini penne is not mini pipe (by name)'),
    ('170416', '115803', 'Facile rice 1 kg: Tropic is medium grain, Amko is parboiled long grain'),
    ('183508', '108563', 'Dukat yogurt 180 g: Tropic is liquid, Amko is set (cvrsti)')
)
insert into public.match_decisions (listing_a, listing_b, decision, note)
select least(t.id, a.id), greatest(t.id, a.id), 'not_same', 'Corrected on 2026-12-24. ' || w.reason
from wrong_pairs w
join public.listings t on t.store_id = 'tropic' and t.external_id = w.tropic_id
join public.listings a on a.store_id = 'amko' and a.external_id = w.amko_id
on conflict (listing_a, listing_b) do update
set decision = excluded.decision,
    decided_by = null,
    decided_at = now(),
    note = excluded.note;
