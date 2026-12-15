-- Ticket 11: named shopping lists for Users.
-- Apply with the Supabase CLI (see bundle/decisions/supabase-cli-migrations.md).
-- Nothing in the existing tables is changed.
-- Lists are private: only their owner reads or changes them. Guests and
-- Admins see nobody else's lists (the Guest list stays in the browser).

-- 1. Shopping lists: one row per named list.
--    user_id is filled in from the logged-in account (auth.uid()), so the app
--    never sends it. Deleting an account deletes its lists.
create table public.shopping_lists (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

-- "My lists" looks up rows by user_id, and the RLS policies below check it.
create index shopping_lists_user_id_idx on public.shopping_lists (user_id);

-- 2. List items: an exact Product and how many.
--    The primary key (list_id, product_id) keeps each Product once per list,
--    like the Guest list, and also works as the index for list_id.
--    Deleting a list deletes its items. Products are never deleted
--    (ticket 05), so product_id has no "on delete".
create table public.shopping_list_items (
  list_id bigint not null references public.shopping_lists (id) on delete cascade,
  product_id bigint not null references public.products (id),
  quantity integer not null default 1 check (quantity between 1 and 99),
  added_at timestamptz not null default now(), -- to show items in the order they were added
  primary key (list_id, product_id)
);

-- Index for the foreign key to products (Postgres does not add one itself).
create index shopping_list_items_product_id_idx on public.shopping_list_items (product_id);

-- 3. Security (RLS).
alter table public.shopping_lists enable row level security;
alter table public.shopping_list_items enable row level security;

-- Start from no rights at all, then give logged-in users only what they need.
-- Guests (anon) get nothing.
revoke all on table public.shopping_lists, public.shopping_list_items
  from anon, authenticated, service_role;

-- Lists: read, create, delete, and change only the name.
-- (Column grant: user_id and created_at can never be changed from the app.)
grant select, insert, delete on table public.shopping_lists to authenticated;
grant update (name) on table public.shopping_lists to authenticated;

-- Items: read, add, remove, and change only the quantity.
grant select, insert, delete on table public.shopping_list_items to authenticated;
grant update (quantity) on table public.shopping_list_items to authenticated;

-- (select auth.uid()) is wrapped in a select so Postgres works it out once
-- per query instead of once per row.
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

-- Items belong to whoever owns their list.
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
