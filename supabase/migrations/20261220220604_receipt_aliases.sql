alter table public.price_submissions
  add column receipt_line text,
  add constraint price_submissions_receipt_line_check
    check (receipt_line is null or (receipt_id is not null and length(btrim(receipt_line)) between 1 and 200));

grant insert (receipt_line) on table public.price_submissions to authenticated;

create table public.receipt_aliases (
  id bigint generated always as identity primary key,
  store_id text not null references public.stores (id),
  receipt_line text not null check (length(btrim(receipt_line)) between 1 and 200),
  product_id bigint not null references public.products (id) on delete cascade,
  approved_by uuid default auth.uid() references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (store_id, receipt_line)
);

create index receipt_aliases_product_id_idx on public.receipt_aliases (product_id);
create index receipt_aliases_approved_by_idx on public.receipt_aliases (approved_by);

alter table public.receipt_aliases enable row level security;
revoke all on table public.receipt_aliases from anon, authenticated, service_role;
grant select (id, store_id, receipt_line, product_id, updated_at)
  on table public.receipt_aliases to anon, authenticated;
grant insert (store_id, receipt_line, product_id)
  on table public.receipt_aliases to authenticated;
grant update (product_id, approved_by, updated_at)
  on table public.receipt_aliases to authenticated;

create policy "Everyone reads receipt aliases"
  on public.receipt_aliases for select
  to anon, authenticated
  using (true);

create policy "Admins add receipt aliases"
  on public.receipt_aliases for insert
  to authenticated
  with check ((select private.is_admin()) and approved_by = (select auth.uid()) and pg_trigger_depth() > 0);

create policy "Admins replace receipt aliases"
  on public.receipt_aliases for update
  to authenticated
  using ((select private.is_admin()) and pg_trigger_depth() > 0)
  with check ((select private.is_admin()) and approved_by = (select auth.uid()) and pg_trigger_depth() > 0);

create function private.remember_receipt_alias()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.receipt_aliases (store_id, receipt_line, product_id)
  values (new.store_id, btrim(new.receipt_line), new.product_id)
  on conflict (store_id, receipt_line) do update
    set product_id = excluded.product_id,
        approved_by = (select auth.uid()),
        updated_at = now();
  return null;
end;
$$;

revoke execute on function private.remember_receipt_alias() from public, anon;

create trigger remember_receipt_alias
  after update of status on public.price_submissions
  for each row
  when (old.status = 'pending' and new.status = 'approved'
        and new.receipt_line is not null and new.product_id is not null)
  execute function private.remember_receipt_alias();

create or replace function public.submit_receipt(
  target_store text,
  bought_on date,
  photo_path text,
  items jsonb
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_receipt_id bigint;
begin
  if jsonb_typeof(items) is distinct from 'array' then
    raise exception 'The receipt lines must be a list.';
  end if;
  if jsonb_array_length(items) not between 1 and 100 then
    raise exception 'A receipt needs between 1 and 100 lines.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(items) as x
    where x ->> 'product_id' is not null
    group by x ->> 'product_id'
    having count(*) > 1
  ) then
    raise exception 'The same product is on this receipt twice. Send it only once.';
  end if;

  insert into public.receipt_submissions (store_id, receipt_date, image_path)
  values (target_store, bought_on, photo_path)
  returning id into v_receipt_id;

  insert into public.price_submissions (
    receipt_id, store_id, seen_on, price, product_id,
    new_name, new_brand, new_category, new_size, new_unit, new_barcode,
    receipt_line
  )
  select
    v_receipt_id, target_store, bought_on, x.price, x.product_id,
    btrim(x.new_name), btrim(x.new_brand), x.new_category, x.new_size, x.new_unit, x.new_barcode,
    nullif(btrim(x.receipt_line), '')
  from jsonb_to_recordset(items) as x(
    price numeric, product_id bigint,
    new_name text, new_brand text, new_category text, new_size numeric, new_unit text, new_barcode text,
    receipt_line text
  );

  return v_receipt_id;
end;
$$;
