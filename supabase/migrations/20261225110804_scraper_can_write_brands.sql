-- Bulk brand import: `npm run brands:import` (scrapers/brands-import.ts) adds brands
-- and spellings from a checked file. It uses the secret (service_role) key, which could
-- only read the `brands` table (see 20261219144303_add_brands_table.sql).
-- This lets it add a brand and change the spellings of a brand, the same two things an
-- Admin can do in the app. It still cannot delete a brand or change a name, and
-- no other table changes. Apply with the Supabase CLI after telling the team
-- (see bundle/decisions/supabase-cli-migrations.md).
grant insert on table public.brands to service_role;
grant update (aliases) on table public.brands to service_role;
