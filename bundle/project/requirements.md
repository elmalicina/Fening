---
type: Project
title: MVP requirements
description: Approved Fening MVP scope, user flows, domain model, technology and milestones (Phase 1).
source: ["Phase 1 requirements interview (Grill With Docs), 2026-12-05 to 2026-12-07", "team requirements revision, 2026-12-07", "scrapers/README.md", "docs/spec/mvp-spec.md", ".scratch/fening-mvp/issues/", "ticket 09 decisions, 2026-12-15", "ticket 10 decisions, 2026-12-15", "ticket 11 Guest list decision, 2026-12-15", "Bosnian interface decision, 2026-12-23", "Konzum removed, 2026-12-23"]
verified: 2026-12-23
timestamp: 2026-12-23
tags: [requirements, mvp, phase-1]
---
# MVP requirements

Fening is a local, non-commercial university app. Users choose **exact Products** without seeing prices, then compare the whole shopping list across Stores. Out of scope: expense tracking, spending analytics, physical shops, public hosting.

## Words

- **Store**: a supermarket company (Bingo, Amko, Tropic; Konzum was removed, see [decision](../decisions/remove-konzum.md)). Never a physical shop.
- **Product**: one exact item (brand, name, size, variant). **Comparison group**: interchangeable Products; only used to organise search results.
- **Listing**: a Product as one Store sells it. It may have no Product yet (unmatched).
- **Price**: what a Store charges for a Listing at a time, with its source (scraper, admin, submission).
- **Submission item**: one proposed Price (and maybe a new Product) waiting for an Admin. Several can share one **Receipt submission**.
- **Receipt alias**: one Store's receipt name for a Product, saved when an Admin approves the link.
- **Roles**: Guest (not logged in), User, Admin.

## User flows

1. **Build a list.** Search (diacritics optional) or browse a category. Results show name, brand, size, variant, never prices. Pick an exact Product, set the quantity, remove items. Guests have one temporary list in the browser tab (`sessionStorage`, deleted when the tab closes; changed in ticket 11, see [the decision](../decisions/guest-list-session.md)); Users have several named lists.
2. **Compare.** One breakdown per Store: items, quantities, unit prices, subtotals, total, missing items, last check date, "may be outdated" after 7 days. Complete Stores first, ranked by total, cheapest marked; then incomplete Stores, ranked by total, with "N items missing". Missing prices never count as 0. No substitution. Optional split-across-Stores suggestion. "Compare this product" runs the same screen for one item.
3. **Submit (User).** Manual form, or an optional receipt photo read by OCR that the user corrects. Existing Product: price + date. New Product: Store, category, brand, name, size + unit, price, date, optional barcode. One receipt can give many items. Not allowed for Listings that have a scraped price.
4. **Review (Admin).** Approve or reject each Submission item; the screen shows the receipt (if any) and the Product's prices at other Stores. Rejected items change nothing public. The receipt image is deleted once all its items are decided. Admins also work the scraper's match review queue.
5. **Scraper run (laptop, by hand).** Read Admin match decisions from Supabase, scrape enabled sources, store every Listing, then match in a separate TypeScript step, save Prices only when they change.

## Data rules

- Supabase is the single source of truth. Listings and price history are never deleted because of a matching decision. See [ingest then match](../decisions/ingest-then-match.md).
- Matching order: confirmed decision, barcode, exact name, fuzzy name (0.90 or more); 0.70 to 0.90 goes to Admin review.
- A new Price row only when price, regular price or sale status changes; each Listing keeps a "last checked" date.
- Scraped Price wins for its Listing; submissions fill the gaps.
- Read access: everyone reads Stores, Products, matched Listings, Prices. Lists: owner only. Submissions and receipt images: submitter and Admins. Approvals and match queues: Admins. Admin role is set directly in the database.
- Receipt privacy: see [receipt images](../decisions/receipt-images-privacy.md). Scraping rules: see [source policy](../decisions/scraper-source-policy.md).

## Technology

Approved stack in `CLAUDE.md` plus [stack additions](../decisions/stack-additions.md). Supabase Auth (email and password), RLS and Storage. Bosnian interface with an English option ([decision](../decisions/bosnian-language.md)), mobile-first. Tests: `node:test` for business logic, a manual checklist in each pull request. No hosting; the app runs locally.

## Milestones (about two weeks each)

| # | Work |
|---|---|
| M1 | Tables and RLS, receipt bucket, login and roles, scraper ingest and matching into Supabase, OCR spike with 10 real receipts |
| M2 | React Router, price-free search and categories, product details, Guest list, named lists with quantities |
| M3 | Comparison screen, "Compare this product", manual submissions, Admin review screens |
| M4 | Receipt flow (OCR, correction, suggestions, aliases, image deletion), tests, polish |

**Cut first if behind:** split suggestion, several named lists (fall back to one), saving the Guest list after login, Receipt aliases.

**After the MVP:** "Any brand" list items, in-shop vs online prices, price charts, Google login, installable app (PWA), expense tracking.

## Spec and tickets

- Full specification (user stories, modules, test seams): `docs/spec/mvp-spec.md`.
- 19 tickets with blocking order and acceptance criteria: `.scratch/fening-mvp/issues/`. Ticket 01 is done (pull request #2); tickets 02, 03 and 06 can start now.
- Test seams (`node:test`): price comparison, receipt reading, scraper ingest and matching. Screens, login and RLS use manual checklists, including a written RLS checklist.
- Confirmed in ticket 09: a Store's "last verification date" is the oldest item date in its breakdown; incomplete Stores are ranked by fewest missing items, then by total. All comparison rules are in [completed tasks](../tasks/completed-tasks.md), item 23. Confirmed in ticket 10: the split suggestion is measured against the cheapest Store that sells every available item, and if no single Store sells everything the split is still shown, without a saving (item 24).

## Open

- Work split: the team decides later.
- Ticket details to confirm: the optional barcode is checked for a valid check digit (ticket 15).
- Terms and `robots.txt` of eshop.tropic.ba, amkoshop.ba, bingotuzla.ba not yet checked.
- Receipt OCR quality unknown until the M1 spike.
