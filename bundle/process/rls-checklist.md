---
type: Process
title: RLS checklist
description: One row per table, showing who can read and write it and how that was tested by hand.
source: ["ticket 03", "supabase/migrations/20261208000000_create_profiles.sql", "ticket 04", "supabase/migrations/20261211120000_create_stores_listings_prices.sql"]
verified: 2026-12-11
timestamp: 2026-12-11
tags: [rls, supabase, security, checklist]
---
# RLS checklist

Row Level Security (RLS) decides which rows each user may see or change. Every new table gets a row here in the same ticket that creates it. Mark "Tested" only after trying it by hand.

| Table | RLS on | Read | Write | Tested |
|---|---|---|---|---|
| `profiles` | yes | A logged-in user reads only their own row. Guests read nothing. | Nobody from the app. Admin is set in the database. | Yes, all four checks below, by hand, 2026-12-10 |
| `stores` | yes | Everyone, also Guests. | Nobody from the app. Rows are added by migrations. | Partly, see below |
| `listings` | yes | Everyone, also Guests. | Only the scraper's secret key (insert, update). Never deleted. | Partly, see below |
| `prices` | yes | Everyone, also Guests. | Only the scraper's secret key (insert only). Never changed or deleted. | Partly, see below |
| `latest_prices` (view) | uses the reader's rules | Everyone, also Guests. | Not writable (it is a view). | Partly, see below |

## How to test `profiles`
1. Logged out, reading `profiles` returns no rows or a permission error.
2. Logged in as user A, reading `profiles` returns only A's row, never B's.
3. As a regular user, trying to update your own `role` to `admin` fails.
4. A new sign-up gets a profile with role `user`.

## How to test `stores`, `listings`, `prices`
1. Logged out, reading all three tables and `latest_prices` returns rows. Done 2026-12-11 (4 stores, 3,261 listings, prices and latest prices).
2. Logged out or as a regular user, adding, changing or deleting a row fails. Checked 2026-12-11 only through the database permissions (Guests and Users have read access only); not yet tried by hand.
3. Running the ingest twice with the same files adds no Price rows. Done 2026-12-11 (second run: 0 added).

## Known choices
- Sign-up says when an email already has an account. This lets anyone check whether an email is registered (accepted for the MVP).
- The password rules are checked in the browser only. Supabase's own password settings are separate.
