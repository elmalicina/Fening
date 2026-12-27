create table public.stores (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  website text
);

insert into public.stores (id, name, website) values
  ('tropic', 'Tropic', 'https://eshop.tropic.ba'),
  ('amko', 'Amko', 'https://amkoshop.ba'),
  ('bingo', 'Bingo', 'https://www.bingotuzla.ba'),
  ('konzum', 'Konzum', 'https://www.konzum.co.ba');

create table public.listings (
  id bigint generated always as identity primary key,
  store_id text not null references public.stores (id),
  external_id text not null,
  name text not null,
  url text,
  image_url text,
  sku text,
  barcode text,
  store_category text,
  unit_of_measurement text,
  in_stock boolean,
  first_seen_at timestamptz not null default now(),
  last_checked_at timestamptz not null,
  unique (store_id, external_id)
);

create table public.prices (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings (id),
  price numeric(10, 2) not null check (price > 0),
  regular_price numeric(10, 2) check (regular_price > 0),
  on_sale boolean not null default false,
  sale_valid_to date,
  source text not null check (source in ('scraper', 'admin', 'submission')),
  observed_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (listing_id, source, observed_at)
);

create index prices_listing_newest_idx on public.prices (listing_id, observed_at desc);

create view public.latest_prices
with (security_invoker = true) as
select distinct on (listing_id)
  listing_id, price, regular_price, on_sale, sale_valid_to, source, observed_at
from public.prices
order by listing_id, observed_at desc, id desc;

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

revoke all on table public.stores, public.listings, public.prices, public.latest_prices
  from service_role;
grant select on table public.stores, public.latest_prices to service_role;
grant select, insert, update on table public.listings to service_role;
grant select, insert on table public.prices to service_role;
