-- Ticket 13: Admins decide uncertain match pairs from the app.
-- Apply with the Supabase CLI (see bundle/decisions/supabase-cli-migrations.md).
-- No table is created or changed; only new rights and one function.
--
-- Until now only the match command (secret key) could write decisions.
-- After this migration an Admin can, through resolve_match_review():
--   - save a decision ("same" or "not_same") with who decided and when
--   - remove the pair from the review list
--   - on "same": link the two Listings to one Product straight away,
--     so nobody has to run `npm run match` first.

-- 1. Rights for logged-in users. RLS below lets only Admins use them.
--    insert: save a decision. delete: remove a decided pair from the list.
--    update (product_id): only this one column of a Listing, nothing else.
grant insert on table public.match_decisions to authenticated;
grant delete on table public.match_review_items to authenticated;
grant update (product_id) on table public.listings to authenticated;

-- 2. Security (RLS): only Admins, and a decision is always saved in the
--    Admin's own name (decided_by cannot be someone else).
create policy "Admins save match decisions"
  on public.match_decisions for insert
  to authenticated
  with check ((select private.is_admin()) and decided_by = (select auth.uid()));

create policy "Admins remove decided review items"
  on public.match_review_items for delete
  to authenticated
  using ((select private.is_admin()));

create policy "Admins link listings to products"
  on public.listings for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 3. Decide one review pair, all in one step: if anything fails, nothing is
--    saved (a function runs as one transaction).
--    security invoker: it runs with the caller's own rights, so the RLS rules
--    above still apply. A non-Admin is refused twice: by the check at the
--    start and by the policies.
--    Returns the saved decision: 'same' or 'not_same'.
--
--    On "same" the two Products are merged, the same way the match command
--    does it: every Listing of the smaller Product moves to the bigger one
--    (equal size: the older Product, with the smaller id, is kept). So the
--    next `npm run match` keeps the result instead of undoing it.
--    The emptied Product is not deleted (shopping lists may point to it);
--    a known issue left for a later ticket.
create function public.resolve_match_review(item_id bigint, same boolean)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.match_review_items;
  v_decision text := case when same then 'same' else 'not_same' end;
  v_product_a bigint;
  v_product_b bigint;
  v_count_a integer;
  v_count_b integer;
  v_keep bigint; -- the Product that stays
  v_drop bigint; -- the Product whose Listings move to v_keep
begin
  if not (select private.is_admin()) then
    raise exception 'Only Admins can decide match pairs.' using errcode = '42501';
  end if;

  -- Take the pair off the review list first. Deleting locks the row, so if two
  -- Admins decide the same pair at once, the second one finds nothing.
  -- (A "select ... for update" would need the update right on this table,
  -- which Admins do not get.)
  delete from public.match_review_items
  where id = item_id
  returning * into r;
  if not found then
    raise exception 'This pair was already decided or does not exist.';
  end if;

  begin
    insert into public.match_decisions (listing_a, listing_b, decision, decided_by)
    values (r.listing_a, r.listing_b, v_decision, (select auth.uid()));
  exception when unique_violation then
    raise exception 'This pair already has a decision.';
  end;

  if not same then
    return v_decision; -- "not the same": nothing else changes
  end if;

  select product_id into v_product_a from public.listings where id = r.listing_a;
  select product_id into v_product_b from public.listings where id = r.listing_b;

  if v_product_a is not distinct from v_product_b then
    -- Already in the same Product, or neither has one yet (then the next
    -- `npm run match` links them, using the decision saved above).
    return v_decision;
  elsif v_product_a is null then
    update public.listings set product_id = v_product_b where id = r.listing_a;
    return v_decision;
  elsif v_product_b is null then
    update public.listings set product_id = v_product_a where id = r.listing_b;
    return v_decision;
  end if;

  -- Lock the Listings of both Products, always in id order, so two Admins
  -- merging overlapping Products wait for each other instead of deadlocking.
  perform 1
  from public.listings
  where product_id in (v_product_a, v_product_b)
  order by id
  for update;

  select count(*) into v_count_a from public.listings where product_id = v_product_a;
  select count(*) into v_count_b from public.listings where product_id = v_product_b;

  -- The bigger Product stays; equal size: the older one (smaller id) stays.
  if v_count_a > v_count_b or (v_count_a = v_count_b and v_product_a < v_product_b) then
    v_keep := v_product_a;
    v_drop := v_product_b;
  else
    v_keep := v_product_b;
    v_drop := v_product_a;
  end if;

  update public.listings set product_id = v_keep where product_id = v_drop;
  return v_decision;
end;
$$;

-- Functions are callable by everyone by default: allow logged-in users only.
revoke execute on function public.resolve_match_review(bigint, boolean) from public, anon;
grant execute on function public.resolve_match_review(bigint, boolean) to authenticated;
