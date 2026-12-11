-- Ticket 04: tables for the scraper ingest (Stores, Listings, Prices).
-- Run once on the shared Supabase project (SQL Editor). Do not run it twice.
-- Products and matching come later (ticket 05), so a Listing has no Product yet.

-- 1. Stores: one row per supermarket company (never a physical shop).
--    The id is the same short name the scraper uses (scrapers/stores/*.ts).
create table public.stores (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  website text
);

insert into public.stores (id, name, website) values
  ('tropic', 'Tropic', 'https://eshop.tropic.ba'),
  ('amko', 'Amko', 'https://amkoshop.ba'),
  ('bingo', 'Bingo', 'https://www.bingotuzla.ba'),
  ('konzum', 'Konzum', 'https://www.konzum.co.ba');  -- no scraper; Admin and User prices later

-- 2. Listings: one product exactly as one Store sells it.
--    A Listing is unique per Store and the shop's own product id (external_id),
--    so running the ingest again updates the row instead of adding a copy.
create table public.listings (
  id bigint generated always as identity primary key,
  store_id text not null references public.stores (id),
  external_id text not null,           -- the shop's product id (RawProduct.id)
  name text not null,                  -- original name, never changed
  url text,
  image_url text,
  sku text,                            -- store article code, NOT a barcode
  barcode text,                        -- EAN/GTIN only if the store shows one
  store_category text,
  unit_of_measurement text,
  in_stock boolean,
  first_seen_at timestamptz not null default now(),
  last_checked_at timestamptz not null, -- moves on every scraper run
  unique (store_id, external_id)
);

-- 3. Prices: the price history of a Listing. Rows are only added, never changed.
--    The ingest adds a row only when price, regular price or sale status changed.
create table public.prices (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings (id),
  price numeric(10, 2) not null check (price > 0),           -- what you pay now (KM)
  regular_price numeric(10, 2) check (regular_price > 0),    -- price without sale
  on_sale boolean not null default false,
  sale_valid_to date,
  source text not null check (source in ('scraper', 'admin', 'submission')),
  observed_at timestamptz not null,                          -- when the price was seen
  created_at timestamptz not null default now(),
  -- Safety net: the same price observation can never be saved twice.
  unique (listing_id, source, observed_at)
);

-- Makes "newest price of each Listing" fast.
create index prices_listing_newest_idx on public.prices (listing_id, observed_at desc);

-- 4. latest_prices: a view (saved query) with only the newest price per Listing.
--    security_invoker = true means the reader's own permissions (RLS) apply.
create view public.latest_prices
with (security_invoker = true) as
select distinct on (listing_id)
  listing_id, price, regular_price, on_sale, sale_valid_to, source, observed_at
from public.prices
order by listing_id, observed_at desc, id desc;

-- 5. Security (RLS): everyone may read; nobody may write from the app.
--    The scraper writes with the secret key (service_role), which skips RLS.
alter table public.stores enable row level security;
alter table public.listings enable row level security;
alter table public.prices enable row level security;

revoke all on table public.stores, public.listings, public.prices, public.latest_prices
  from anon, authenticated;
grant select on table public.stores, public.listings, public.prices, public.latest_prices
  to anon, authenticated;

create policy "Everyone reads stores"
  on public.stores for select
  to anon, authenticated
  using (true);

create policy "Everyone reads listings"
  on public.listings for select
  to anon, authenticated
  using (true);

create policy "Everyone reads prices"
  on public.prices for select
  to anon, authenticated
  using (true);

-- 6. What the scraper (service_role) may do: read, add and update Listings,
--    only add Prices. Listings and price history are never deleted (ingest-then-match).
revoke all on table public.stores, public.listings, public.prices, public.latest_prices
  from service_role;
grant select on table public.stores, public.latest_prices to service_role;
grant select, insert, update on table public.listings to service_role;
grant select, insert on table public.prices to service_role;
