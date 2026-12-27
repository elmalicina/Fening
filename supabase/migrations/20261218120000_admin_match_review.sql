grant insert on table public.match_decisions to authenticated;
grant delete on table public.match_review_items to authenticated;
grant update (product_id) on table public.listings to authenticated;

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
  v_keep bigint;
  v_drop bigint;
begin
  if not (select private.is_admin()) then
    raise exception 'Only Admins can decide match pairs.' using errcode = '42501';
  end if;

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
    return v_decision;
  end if;

  select product_id into v_product_a from public.listings where id = r.listing_a;
  select product_id into v_product_b from public.listings where id = r.listing_b;

  if v_product_a is not distinct from v_product_b then
    return v_decision;
  elsif v_product_a is null then
    update public.listings set product_id = v_product_b where id = r.listing_a;
    return v_decision;
  elsif v_product_b is null then
    update public.listings set product_id = v_product_a where id = r.listing_b;
    return v_decision;
  end if;

  perform 1
  from public.listings
  where product_id in (v_product_a, v_product_b)
  order by id
  for update;

  select count(*) into v_count_a from public.listings where product_id = v_product_a;
  select count(*) into v_count_b from public.listings where product_id = v_product_b;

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

revoke execute on function public.resolve_match_review(bigint, boolean) from public, anon;
grant execute on function public.resolve_match_review(bigint, boolean) to authenticated;
