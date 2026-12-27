alter table public.products
  add constraint products_barcode_format
    check (barcode is null or barcode ~ '^([0-9]{8}|[0-9]{12,14})$');

create unique index products_barcode_unique
  on public.products (barcode)
  where barcode is not null;

grant update (barcode) on table public.products to authenticated;
