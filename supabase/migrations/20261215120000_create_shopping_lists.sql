create table public.shopping_lists (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

create index shopping_lists_user_id_idx on public.shopping_lists (user_id);

create table public.shopping_list_items (
  list_id bigint not null references public.shopping_lists (id) on delete cascade,
  product_id bigint not null references public.products (id),
  quantity integer not null default 1 check (quantity between 1 and 99),
  added_at timestamptz not null default now(),
  primary key (list_id, product_id)
);

create index shopping_list_items_product_id_idx on public.shopping_list_items (product_id);

alter table public.shopping_lists enable row level security;
alter table public.shopping_list_items enable row level security;

revoke all on table public.shopping_lists, public.shopping_list_items
  from anon, authenticated, service_role;

grant select, insert, delete on table public.shopping_lists to authenticated;
grant update (name) on table public.shopping_lists to authenticated;

grant select, insert, delete on table public.shopping_list_items to authenticated;
grant update (quantity) on table public.shopping_list_items to authenticated;

create policy "Users read their own lists"
  on public.shopping_lists for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users create their own lists"
  on public.shopping_lists for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users rename their own lists"
  on public.shopping_lists for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete their own lists"
  on public.shopping_lists for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users read items of their own lists"
  on public.shopping_list_items for select
  to authenticated
  using (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and l.user_id = (select auth.uid())
  ));

create policy "Users add items to their own lists"
  on public.shopping_list_items for insert
  to authenticated
  with check (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and l.user_id = (select auth.uid())
  ));

create policy "Users change items of their own lists"
  on public.shopping_list_items for update
  to authenticated
  using (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and l.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and l.user_id = (select auth.uid())
  ));

create policy "Users remove items from their own lists"
  on public.shopping_list_items for delete
  to authenticated
  using (exists (
    select 1 from public.shopping_lists l
    where l.id = list_id and l.user_id = (select auth.uid())
  ));
