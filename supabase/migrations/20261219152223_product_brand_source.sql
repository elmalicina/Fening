alter table public.products
  add column brand_source text not null default 'auto'
    check (brand_source in ('auto', 'admin', 'none'));

alter table public.products
  add constraint products_brand_matches_source
    check (
      brand_source = 'auto'
      or (brand_source = 'admin' and brand is not null)
      or (brand_source = 'none' and brand is null)
    );

grant update (brand, brand_source) on table public.products to authenticated;

create policy "Admins set product brands"
  on public.products for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
