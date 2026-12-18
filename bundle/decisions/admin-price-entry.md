---
type: Decision
title: Admin price entry
description: How Admins enter or correct a price directly, without the submission queue (ticket 16).
source: ["ticket 16 plan approved by the user, 2026-12-18", "supabase/migrations/20261218190000_admin_price_entry.sql", "src/lib/submissions.ts", "src/pages/AdminPrice.tsx"]
verified: 2026-12-18
timestamp: 2026-12-18
tags: [admin, prices, rls, supabase, decision]
---
# Admin price entry

- An Admin enters a price at `/admin/price?product=ID`, opened from the "Set price" link in search, or next to a missing item on the compare screen. Admins see "Set price" in place of "Submit a price". The price is public right away.
- One database function, `admin_set_price(target_product, target_store, new_price)`, saves it. It runs with the Admin's own rights (`security invoker`), so RLS still applies, and it saves everything or nothing. It refuses non-Admins, prices outside 0 to 10000 KM or with more than 2 decimals, unknown Products or Stores, and Stores with a scraped price for the Product.
- The Price has source `admin` and counts from the moment it is entered. There is no date field. A correction is just a newer Price, and the newest is shown. Chosen by the user, because a date field would need rights to change existing Prices.
- One Store and Product share one hand-made Listing (`origin` is not `scraper`). Admin prices and approved User prices go on the same Listing, so the newest wins. If there is none, the function creates one with `origin` = `admin`. For this, `review_submission` and `review_new_product` now reuse any hand-made Listing, not only `submission` ones. Before, an approval after an Admin price failed with a duplicate `external_id`.
- Admin prices cannot be deleted from the app, so only real prices are entered.

**Why:** the ticket asks for prices from Stores with no working scraper (Konzum), shown at once, with scraped prices winning. Reusing the ticket 14 pattern (one `security invoker` function, insert-only rights) kept the change small: no table, no new grant, two policies.
