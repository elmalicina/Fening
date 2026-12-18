---
type: Process
title: RLS checklist
description: One row per table, showing who can read and write it and how that was tested by hand.
source: ["ticket 03", "supabase/migrations/20261208000000_create_profiles.sql", "ticket 04", "supabase/migrations/20261211120000_create_stores_listings_prices.sql", "ticket 05", "supabase/migrations/20261211150000_create_products_and_matching.sql", "ticket 11", "supabase/migrations/20261215120000_create_shopping_lists.sql", "ticket 14", "supabase/migrations/20261216182959_create_price_submissions.sql", "ticket 13", "supabase/migrations/20261218120000_admin_match_review.sql"]
verified: 2026-12-16
timestamp: 2026-12-18
tags: [rls, supabase, security, checklist]
---
# RLS checklist

Row Level Security (RLS) decides which rows each user may see or change. Every new table gets a row here in the same ticket that creates it. Mark "Tested" only after trying it by hand.

| Table | RLS on | Read | Write | Tested |
|---|---|---|---|---|
| `profiles` | yes | A logged-in user reads only their own row. Guests read nothing. | Nobody from the app. Admin is set in the database. | Yes, all four checks below, by hand, 2026-12-10 |
| `stores` | yes | Everyone, also Guests. | Nobody from the app. Rows are added by migrations. | Partly, see below |
| `listings` | yes | Everyone, also Guests. | The scraper's secret key (insert, update). Admins add a Listing with `origin` = `submission` when they approve a price (ticket 14). Admins change only `product_id`, through `resolve_match_review()` (ticket 13). Never deleted. | Partly, see below |
| `prices` | yes | Everyone, also Guests. | The scraper's secret key (insert only). Admins add Prices with source `submission`, only through approving (ticket 14). Never changed or deleted. | Partly, see below |
| `latest_prices` (view) | uses the reader's rules | Everyone, also Guests. | Not writable (it is a view). | Partly, see below |
| `products` | yes | Everyone, also Guests. | Only the match command (secret key: insert, update). Never deleted. | Partly, see below |
| `match_decisions` | yes | Only Admins (`private.is_admin()` reads `profiles.role`). | The match command (insert). Admins insert, always in their own name (`decided_by`), through `resolve_match_review()` (ticket 13, runs with the Admin's own rights). Never changed or deleted. | Partly, see below |
| `match_review_items` | yes | Only Admins. | The match command (insert, delete when the list is refreshed). Admins delete a pair when they decide it, through `resolve_match_review()` (ticket 13). | Partly, see below |
| `shopping_lists` | yes | A logged-in user reads only their own lists. Guests and Admins read nobody else's. | The owner only: create, rename (`name` column only), delete. `user_id` is set from the login, never by the app. | Partly, see below |
| `shopping_list_items` | yes | Only the owner of the list. | The owner of the list only: add, change `quantity`, remove. Deleted with their list. | Partly, see below |
| `price_submissions` | yes | A User reads only their own submissions; Admins read all. Guests read nothing. | Users add only for themselves, status `pending`, date not in the future, and only when the Store has no scraped price for the Product. Only Admins approve or reject, through `review_submission()` (runs with the Admin's own rights). Nobody deletes from the app. | Partly, see below |

## How to test `profiles`
1. Logged out, reading `profiles` returns no rows or a permission error.
2. Logged in as user A, reading `profiles` returns only A's row, never B's.
3. As a regular user, trying to update your own `role` to `admin` fails.
4. A new sign-up gets a profile with role `user`.

## How to test `stores`, `listings`, `prices`
1. Logged out, reading all three tables and `latest_prices` returns rows. Done 2026-12-11 (4 stores, 3,261 listings, prices and latest prices).
2. Logged out or as a regular user, adding, changing or deleting a row fails. Checked 2026-12-11 only through the database permissions (Guests and Users have read access only); not yet tried by hand.
3. Running the ingest twice with the same files adds no Price rows. Done 2026-12-11 (second run: 0 added).

## How to test `products`, `match_decisions`, `match_review_items`
1. Logged out, reading `products` returns rows. Done 2026-12-11 (3,200 rows).
2. Logged out, reading `match_decisions` and `match_review_items` is refused. Done 2026-12-11.
3. Logged out, calling `set_listing_products` is refused. Done 2026-12-11.
4. As a regular user, `match_review_items` returns 0 rows. Not yet tried by hand.
5. As an Admin, `match_review_items` returns the review pairs (16 on 2026-12-11). Not yet tried by hand.
6. Logged out or as a regular user, calling `resolve_match_review`, adding a `match_decisions` row, deleting a review item or changing a Listing's `product_id` is refused (ticket 13). Not yet tried by hand.
7. As an Admin, Confirm saves a `same` decision in the Admin's name, removes the pair, and puts both Listings in one Product; Reject saves `not_same` and moves nothing. Deciding the same pair twice is refused (ticket 13). Not yet tried by hand.

## How to test `shopping_lists`, `shopping_list_items`
1. Logged out, reading or adding to either table is refused. Done 2026-12-15 through the app's Supabase client in the browser ("permission denied" for reading both tables and adding a list).
2. User A creates a list with items; logged in as user B, neither the list nor its items show up. Done 2026-12-15 by the user: A's list and `/compare?list=` show "not found" for B.
3. As user B, renaming, deleting or adding items to A's list (by its id) changes nothing. Not yet tried by hand.
4. Deleting a list also deletes its items. Not yet tried by hand.

## How to test `price_submissions` (ticket 14)
1. Logged out, reading or adding submissions is refused. Done 2026-12-16 on the shared database (reading, adding and `review_submission` all "permission denied").
2. User A submits a price; logged in as user B, A's submission does not show up.
3. As a User, submitting for a Store that has a scraped price for the Product is refused (also when sent directly, not through the form).
4. As a User, calling `review_submission`, changing a submission's status or adding a Price directly is refused.
5. As an Admin, all pending submissions show up; approving adds a Price with source `submission` (and a Listing with `origin` = `submission` if the Store had none); rejecting changes no Price or Listing. Done 2026-12-16 by the user in the browser (2 approved, 3 rejected).
6. Approving or rejecting the same submission twice is refused.

All six were also checked on 2026-12-16 on PGlite with every migration (32 checks, throwaway test, not kept); 2 to 4 and 6 are not yet tried on the shared database.

## Known choices
- Sign-up says when an email already has an account. This lets anyone check whether an email is registered (accepted for the MVP).
- The password rules are checked in the browser only. Supabase's own password settings are separate.
