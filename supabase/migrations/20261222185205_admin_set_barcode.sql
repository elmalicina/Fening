-- Barcodes and scanning: an Admin can type the barcode of an existing Product,
-- so a User can scan it later and see the prices (the Scan page).
-- Apply with the Supabase CLI (see bundle/decisions/supabase-cli-migrations.md).
-- Nothing is deleted or changed in existing rows. (A read-only check on
-- 2026-12-22: 1 of 3208 Products has a barcode, and no two share one.)

-- 1. A barcode is only digits: 8 (EAN-8), or 12 to 14 (UPC, EAN-13, GTIN-14).
--    The check digit is tested by the app (scrapers/lib/barcode.ts), like the
--    barcode of a submitted new Product (ticket 15).
alter table public.products
  add constraint products_barcode_format
    check (barcode is null or barcode ~ '^([0-9]{8}|[0-9]{12,14})$');

-- 2. Two Products never have the same barcode: a scan must find one Product.
--    (Many Products have no barcode, and null is allowed many times.)
create unique index products_barcode_unique
  on public.products (barcode)
  where barcode is not null;

-- 3. Admins change only this column, and only through the policy that already
--    exists for brands ("Admins set product brands": Admins only, any row).
--    Products stay readable by everyone, and only the match command and the
--    approval functions add them.
grant update (barcode) on table public.products to authenticated;
