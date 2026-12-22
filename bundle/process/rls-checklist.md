---
type: Process
title: RLS checklist
description: One row per table, showing who can read and write it and how that was tested by hand.
source: ["barcode and scan", "supabase/migrations/20261222185205_admin_set_barcode.sql", "ticket 19", "supabase/migrations/20261220220604_receipt_aliases.sql", "ticket 17", "supabase/migrations/20261220152737_receipt_submissions.sql", "ticket 20", "supabase/migrations/20261219144303_add_brands_table.sql", "ticket 03", "supabase/migrations/20261208000000_create_profiles.sql", "ticket 04", "supabase/migrations/20261211120000_create_stores_listings_prices.sql", "ticket 05", "supabase/migrations/20261211150000_create_products_and_matching.sql", "ticket 11", "supabase/migrations/20261215120000_create_shopping_lists.sql", "ticket 14", "supabase/migrations/20261216182959_create_price_submissions.sql", "ticket 13", "supabase/migrations/20261218120000_admin_match_review.sql", "ticket 15", "supabase/migrations/20261218160000_new_product_submissions.sql", "ticket 16", "supabase/migrations/20261218190000_admin_price_entry.sql"]
verified: 2026-12-22
timestamp: 2026-12-22
tags: [rls, supabase, security, checklist]
---
# RLS checklist

Row Level Security (RLS) decides which rows each user may see or change. Every new table gets a row here in the same ticket that creates it. Mark "Tested" only after trying it by hand.

| Table | RLS on | Read | Write | Tested |
|---|---|---|---|---|
| `profiles` | yes | A logged-in user reads only their own row. Guests read nothing. | Nobody from the app. Admin is set in the database. | Yes, all four checks below, by hand, 2026-12-10 |
| `stores` | yes | Everyone, also Guests. | Nobody from the app. Rows are added by migrations. | Partly, see below |
| `listings` | yes | Everyone, also Guests. | The scraper's secret key (insert, update). Admins add a Listing with `origin` = `submission` when they approve a price (ticket 14), or `origin` = `admin` through `admin_set_price()` (ticket 16). Admins change only `product_id`, through `resolve_match_review()` (ticket 13). Never deleted. | Partly, see below |
| `prices` | yes | Everyone, also Guests. | The scraper's secret key (insert only). Admins add Prices with source `submission`, only through approving (ticket 14), and source `admin` through `admin_set_price()` (ticket 16). Never changed or deleted. | Partly, see below |
| `latest_prices` (view) | uses the reader's rules | Everyone, also Guests. | Not writable (it is a view). | Partly, see below |
| `products` | yes | Everyone, also Guests. | The match command (secret key: insert, update). Admins add a Product when they approve a new-Product submission, through `review_new_product()` (ticket 15). Admins change only `brand` and `brand_source` (the "Missing brands" tab, ticket 20) and `barcode` (the "Barcodes" tab, barcode and scan; digits only, unique). Never deleted. | Partly, see below |
| `match_decisions` | yes | Only Admins (`private.is_admin()` reads `profiles.role`). | The match command (insert). Admins insert, always in their own name (`decided_by`), through `resolve_match_review()` (ticket 13, runs with the Admin's own rights). Never changed or deleted. | Partly, see below |
| `match_review_items` | yes | Only Admins. | The match command (insert, delete when the list is refreshed). Admins delete a pair when they decide it, through `resolve_match_review()` (ticket 13). | Partly, see below |
| `shopping_lists` | yes | A logged-in user reads only their own lists. Guests and Admins read nobody else's. | The owner only: create, rename (`name` column only), delete. `user_id` is set from the login, never by the app. | Partly, see below |
| `shopping_list_items` | yes | Only the owner of the list. | The owner of the list only: add, change `quantity`, remove. Deleted with their list. | Partly, see below |
| `price_submissions` | yes | A User reads only their own submissions; Admins read all. Guests read nothing. | Users add only for themselves, status `pending`, date not in the future, and only when the Store has no scraped price for the Product. Only Admins approve or reject, through `review_submission()` (runs with the Admin's own rights). Users may also submit a new Product (ticket 15); only Admins approve it, through `review_new_product()` (create or link). A line may belong to a receipt (`receipt_id`), but only to the User's own, with the same Store and date (ticket 17). Nobody deletes from the app. | Partly, see below |
| `brands` | yes | Only Admins. The match command (secret key) reads it too. | Admins add a brand and change its `aliases` (spellings) only (ticket 20). The name cannot be changed and nothing is deleted. The first rows come from the migration. | No, see below |
| `receipt_submissions` | yes | A User reads only their own receipts; Admins read all. Guests read nothing. | Users add only for themselves, through `submit_receipt()`, with a photo they really uploaded. Admins only empty `image_path`, after the photo is gone. Nobody deletes from the app. | Partly, see below |
| Storage bucket `receipts` (private) | yes (`storage.objects`) | A User reads only photos in their own folder (`<user id>/`); Admins read all. Guests read nothing. | Users upload only to their own folder (JPEG, at most 2 MB). Admins delete a photo only when no line of its receipt is pending. A photo without a receipt: its User may delete it, an Admin only after one day. Never replaced. | Partly, see below |
| `receipt_aliases` | yes | Everyone, also Guests, except `approved_by`. | Only Admins, in their own name, and only inside the trigger that runs when a receipt line is approved (ticket 19). Nobody writes, changes or deletes an alias directly. | Partly, see below |

## How to test product barcodes (barcode and scan)
Before the migration, a read-only query on 2026-12-22 showed 3,208 Products, 1 with a barcode and none shared. The migration was applied the same day; it was not run in a throwaway copy of the database (PGlite was not installed). The user then saved a barcode as an Admin in the "Barcodes" tab, and the Scan page found that Product. The refusals below are not tried by hand yet.
1. Logged out or as a regular User, changing `products.barcode` is refused (a permission error, or 0 rows changed).
2. As an Admin, a barcode of 8 or 12 to 14 digits is saved; letters, 7 digits or 15 digits are refused (`23514`).
3. As an Admin, the same barcode on a second Product is refused (`23505`, "Another product already has this barcode."). Many Products without a barcode are fine.
4. As an Admin, changing any other column of `products` (name, category, ...) is still refused.
5. As an Admin, "Remove barcode" empties it.
6. After `npm run match`, a barcode typed in the app is still there (`npm run match -- --dry-run` shows no change for it).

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

## How to test new-Product submissions (ticket 15)
1. As a User, submitting a new Product (name, brand, category, size, unit, price, date) works; a submission with both a Product and new-Product values, or with a missing value, is refused. Done 2026-12-18 on the shared database: two submissions sent through the form (as an Admin, who has the same insert rule); as a regular User, both wrong submissions sent directly were refused by the check constraints.
2. As a User, calling `review_new_product` or adding a Product directly is refused. Done 2026-12-18 as a regular User ("Only Admins can review submissions."; adding a Product broke the RLS policy). The User also read 0 submissions of other people.
3. As an Admin, "create" adds a Product, a Listing with `origin` = `submission` and a Price with source `submission`, and the submission points to the new Product. Done 2026-12-18 by the user (Polimark mustard 300 g at Amko, 3.00 KM, with a barcode): one new Product, one Listing with `origin` = `submission`, one Price with source `submission`.
4. As an Admin, "link" adds only the Listing (if the Store had none) and the Price for the chosen Product; it is refused if that Store has a scraped price for it. Linking done 2026-12-18 by the user (Dukat milk 0.5% 1 l at Konzum, 1.35 KM): a Konzum Listing and Price were added to the existing Product, no new Product. The refusal for a scraped price is not yet tried.
5. Creating a Product with a barcode that another Product already has is refused. Not yet tried.
6. Approving a new-Product submission with `review_submission` is refused; rejecting it changes no Product, Listing or Price. Rejecting done 2026-12-18 (two test submissions rejected in the Admin area; search finds no new Product). Approving through `review_submission` not yet tried.

## How to test brands (ticket 20)
1. As a Guest or a regular User, reading `brands` returns no rows (or a permission error), and adding or changing a brand is refused.
2. As an Admin, reading `brands` returns the 72 brands; adding a new brand works; adding a brand with the same name in other letters is refused; changing `aliases` works; changing `name` is refused; deleting is refused.
3. `npm run match -- --dry-run` reads the brands and shows 0 products updated (the list is the same as before the table existed).

4. As a Guest or regular User, updating a Product's `brand` or `brand_source` changes 0 rows (RLS says nothing, the row just stays the same).
5. As an Admin, setting a brand (`brand_source` = `admin`) or "no brand, on purpose" (`none`, brand empty) works. A brand set with `brand_source` = `none`, or `admin` with an empty brand, is refused. Changing any other column of a Product (for example `name`) is refused.
6. After `npm run match`, a Product with `brand_source` `admin` or `none` still has the Admin's choice, and ordinary Products are updated as before.

Not yet tried by hand. Part 3 of the ticket (adding spellings in the Admin area) is not built yet.

## Known choices
- Sign-up says when an email already has an account. This lets anyone check whether an email is registered (accepted for the MVP).
- The password rules are checked in the browser only. Supabase's own password settings are separate.

## How to test Admin price entry (ticket 16)
Done 2026-12-18 in a throwaway in-memory copy of the database (PGlite, all migrations): 28 of 28 checks passed. The test was also run against two broken copies of the migration, and it failed on both. Tested by the user in the browser the same day, after the migration was applied.
1. Logged out or as a regular User, calling `admin_set_price` is refused (`42501`), and so is adding an `admin` Listing or Price directly.
2. As an Admin, a Store with a scraped price for the Product is refused. So are prices of 0, 10000, with 3 decimals or empty, and unknown Products or Stores.
3. As an Admin, adding a `scraper` Price or Listing directly is still refused.
4. As an Admin, the first price creates one Listing (`origin` = `admin`). A correction adds a newer Price on the same Listing, and the newest is shown. Guests see it.
5. After an Admin price, approving a User price or linking a new Product for the same Store and Product reuses that Listing, with no duplicate. An Admin price after an approval reuses the `submission` Listing.

## How to test receipts (ticket 17)
Checked 2026-12-20 in a throwaway in-memory copy of the database (PGlite, all migrations, a stand-in for Supabase Storage): 58 of 58 checks passed, and the test failed on two copies of the migration broken on purpose. Applied to the shared database the same day; a read-only query there shows the private bucket, its limits and all the rules. On the shared database, step 1 was tried, and the user reported on 2026-12-20 that sending a real receipt, reviewing it as Admin and the photo deletion after the last decision all work. The other refusals below are not tried there yet.
1. Logged out, reading receipts and calling `submit_receipt` or `receipt_photos_to_delete` are refused, and listing the bucket shows no files. Done 2026-12-20 on the shared database (the bucket was still empty). Uploading a photo is refused too: not yet tried there.
2. User A sends a receipt; logged in as user B, neither the receipt nor the photo can be read, and B cannot add a line to it.
3. As a User, uploading to another User's folder is refused. So is a file that is not a JPEG or is over 2 MB (checked by Supabase Storage itself, not covered by the PGlite test).
4. If one line is refused (for example the Store has a scraped price), no line and no receipt is saved. The same Product twice on one receipt is refused.
5. As an Admin, deleting the photo while a line is pending deletes nothing. After the last decision it works, and the receipt and its lines stay.
6. As a User, deleting the photo of a sent receipt deletes nothing.

## How to test receipt aliases (ticket 19)
Checked 2026-12-20 in a throwaway in-memory copy of the database (PGlite, all migrations, a stand-in for Supabase Storage): 20 of 20 checks passed. The test failed on three broken copies of the migration: without the trigger, without `pg_trigger_depth()`, and with `approved_by` readable. The user tested the receipt page and the Admin card in the browser the same day.
1. A receipt saves each line's name, trimmed; a line typed by hand has none. A name on a submission without a receipt is refused.
2. A Guest, a User and an Admin cannot add an alias directly. An Admin cannot change or delete one directly.
3. Approving a receipt line saves an alias for its Store and Product, in the Admin's name. Approving a new Product (create) does too. Rejecting saves none.
4. The same name approved later for another Product replaces the alias (still one row). The same name at another Store is its own alias.
5. Guests and Users read aliases, but not `approved_by`.

