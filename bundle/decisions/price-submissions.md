---
type: Decision
title: Price submissions and Admin review
description: How Users submit prices for existing Products and how Admins approve or reject them (ticket 14).
source: ["ticket 14 plan approved by the user, 2026-12-16", "supabase/migrations/20261216182959_create_price_submissions.sql", "src/lib/submissions.ts", "src/pages/Admin.tsx"]
verified: 2026-12-16
timestamp: 2026-12-18
tags: [submissions, admin, rls, supabase, decision]
---
# Price submissions and Admin review

- Table `price_submissions`: one price a User saw for one Product at one Store, with status `pending`, `approved` or `rejected`, reviewer and review date. Rights are in the [RLS checklist](../process/rls-checklist.md).
- No submission for a Store that has a scraped price for the Product (checked by RLS, again when approving, and shown as a grey Store in the form). Dates in the future are refused.
- Approving and rejecting go through one database function, `review_submission(id, approve)`. It runs with the Admin's own rights (`security invoker`), so RLS still applies, and it saves everything or nothing. Approve adds a Price with source `submission` and, if the Store had none, a Listing with `origin` = `submission`. Reject changes no public data.
- New column `listings.origin` (`scraper`, `submission`, `admin`). The match command reads only `scraper` Listings, so it never moves a Listing made by an approval to another Product.
- A second approved price for the same Store, Product and day is refused (the `prices` table allows one per day and source).
- A submitted price's age counts from the day the User saw it.
- The Admin area has two tabs: Waiting (each submission next to the Product's prices at other Stores, with a warning when it is under half the cheapest or over double the most expensive) and History (every submission, newest first, read only). Names are not shown, only "by you".
- Approved prices cannot be deleted from the app.

**Why:** the spec says nothing a User sends is public until an Admin approves it, and a scraped price wins. One `security invoker` function keeps the approval in one transaction without skipping RLS, which the Supabase skill advises against. Showing who submitted would need access to `auth.users`; the user decided names are not needed.

**Open:** ticket 16 (Admin price entry) builds on this table and `listings.origin`. Ticket 15 (new Products) uses the same table: see [new Product submissions](new-product-submissions.md).
