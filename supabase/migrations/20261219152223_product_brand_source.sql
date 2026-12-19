-- Ticket 20, part 2: an Admin can choose a Product's brand, or say "no brand,
-- on purpose", and the next `npm run match` keeps that choice.
-- Apply with the Supabase CLI (see bundle/decisions/supabase-cli-migrations.md).
-- Nothing is deleted. The existing Products all stay "auto".

-- 1. Who decided the brand:
--      auto  - the matcher found it in the name (or found none)
--      admin - an Admin chose it; the matcher never changes it
--      none  - an Admin said "no brand, on purpose" (for example fruit and vegetables);
--              the Product stays out of the "Missing brands" list
alter table public.products
  add column brand_source text not null default 'auto'
    check (brand_source in ('auto', 'admin', 'none'));

-- 2. An Admin's choice must make sense: a chosen brand has a name, and
--    "no brand, on purpose" has none.
alter table public.products
  add constraint products_brand_matches_source
    check (
      brand_source = 'auto'
      or (brand_source = 'admin' and brand is not null)
      or (brand_source = 'none' and brand is null)
    );

-- 3. Admins change only these two columns, and only through this policy.
--    (Products stay readable by everyone, and only the match command and the
--    approval functions add them.)
grant update (brand, brand_source) on table public.products to authenticated;

create policy "Admins set product brands"
  on public.products for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
