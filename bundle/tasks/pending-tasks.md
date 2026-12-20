---
type: Reference
title: Pending tasks and next steps
description: Tickets 03 to 18 and 20 are merged; ticket 19 (receipt aliases) is done on its branch and waits for its pull request, so every MVP ticket is built; the scraped prices need a refresh.
source: ["ticket 19 done, 2026-12-20", "pull request #33 merged, gh, 2026-12-20", "scraped prices checked read-only, 2026-12-20", "user plan, 2026-12-04", "CLAUDE.md section 10", "scraper integration report, 2026-12-05", "Phase 1 requirements interview, 2026-12-07", "ticket 03 completed, 2026-12-10", "scraper full-category run, 2026-12-11", "match review approved by the user, 2026-12-11", "ticket 04 ingest run, 2026-12-11", "ticket 05 match run, 2026-12-11", "OCR spike results, 2026-12-12", "pull requests checked with gh, 2026-12-14", "ticket 08 done, 2026-12-14", "pull request #12 merged, git log, 2026-12-14", "design system work, 2026-12-14", "ticket 09 done, 2026-12-15", "ticket 10 done, 2026-12-15", "pull request #16 merged, git log, 2026-12-15", "ticket 11 done, 2026-12-15", "git log, pull request #17 merged, 2026-12-15", "UI redesign done on feature/ui-redesign, 2026-12-15", "pull request #18 merged, gh, 2026-12-16", "ticket 14 done, 2026-12-16", "pull requests #19 and #20 merged, git log, 2026-12-17", "ticket 12 done, 2026-12-17", "pull requests #21 to #23 merged, gh, 2026-12-18", "ticket 15 done, 2026-12-18", "pull requests #24 to #26 merged, gh, 2026-12-18", "ticket 16 done, 2026-12-18", "ticket 20 done, 2026-12-19", "pull requests #27 to #30 merged, git log, 2026-12-19", "ticket 17 done, 2026-12-20", "pull request #31 merged, git log, 2026-12-20", "ticket 18 done, 2026-12-20", "pull request #32 merged, gh, 2026-12-20", "New product fields done, 2026-12-20"]
verified: 2026-12-20
timestamp: 2026-12-20
tags: [progress, next-steps]
---
# Pending tasks

Phase 1 (requirements) is approved. See [MVP requirements](../project/requirements.md) for the milestones. Work follows the 20 tickets in `.scratch/fening-mvp/issues/`, one approved ticket and one branch at a time. Ticket 01 (scraper onto `main`) is done. Ticket 03 (accounts and roles) is done. Ticket 04 (scraper ingest into Supabase) is done (pull request #7). Tickets 05 and 06 are merged (pull requests #8 and #9). Ticket 07 (search and categories) is merged (#10, #11) without its product details page. Ticket 08 (Guest list) is merged (#12). The design system is merged (#13). Ticket 09 (compare the list across Stores) is merged (#14). Ticket 10 (split-across-Stores suggestion) is merged (#16). Ticket 11 (named lists for Users) is merged (#17); its migration is applied to the shared database. The UI redesign is merged (#18, [design system](../decisions/design-system.md)). Ticket 14 (price submissions and Admin review) is merged (#19); its migration is applied to the shared database ([decision](../decisions/price-submissions.md)). Wrong product categories and the split water groups are fixed (#20, rules applied to the shared database with `npm run match`). Ticket 12 (save the Guest list after login) is merged (#21). Ticket 13 (Admin match review screen) is merged (#22); its migration is applied. Ticket 20 (Admin brands and missing brands) is merged (#28 to #30, [decision](../decisions/admin-brands.md)). Ticket 15 (submit a new Product, Admin create-or-link) is merged (#24); its migration is applied to the shared database ([decision](../decisions/new-product-submissions.md)). Two-level categories are merged (#25, #26); their migration is applied ([decision](../decisions/category-hierarchy.md)). Ticket 16 (Admin price entry) is merged (#27); its migration is applied ([decision](../decisions/admin-price-entry.md)). Ticket 17 (receipts) is merged (#31); its migration is applied to the shared database ([decision](../decisions/receipt-submissions.md)). Ticket 18 (Product suggestions for receipt lines) is merged (#32, [decision](../decisions/receipt-suggestions.md)). Filling in New product from a receipt line is merged (#33).

Next, with approval:
- Ticket 19 (receipt aliases): done on branch `feature/receipt-aliases` and its migration is applied ([decision](../decisions/receipt-aliases.md)). Commit, push and the pull request with the manual test checklist. A teammate approves it. Claude never merges.
- Ticket 17 known issue, found while testing 18: when OCR adds a stray number next to a unit price ("X 1,89 1"), the price stays empty although the quantity and line total were read. Proposed fix, not approved yet: line total ÷ quantity, still marked "Check the price" (`src/lib/receiptReader.ts`).
- Two-level categories, later with approval: scrape the new subcategories (Sir first), one at a time, with the Store category ids looked up and a `npm run match -- --dry-run` before writing.
- Ticket 15 known issue: the Admin card shows only the five most similar Products, and there is no search to link any other one. On 2026-12-18 the right Product ("Mlijeko cokoladno 500 ml boca Dukat") was not among them, because the User typed "cokolada" and "500ml". A wrong link can only be undone in the database.
- Ticket 15 checks not tried yet: a duplicate barcode is refused, and linking to a Product whose Store has a scraped price is refused ([RLS checklist](../process/rls-checklist.md)).
- Ticket 13 known issue: a Product emptied by a merge stays, and shopping list items pointing to it are not moved.
- **After ticket 14 is merged:** whoever runs `npm run match` next must `git pull` `main` first. Older copies of `scrapers/match.ts` also match Listings made by approvals and could move them to another Product.
- UI redesign merged (#18): the logged-in home page and dark mode are still to check by hand.
- Redesign follow-ups, each only with approval: product photos in list rows (needs an image field in the list data), photos on the category tiles.
- Ticket 11 RLS checks 3 and 4 by hand (see the [RLS checklist](../process/rls-checklist.md)).
- Product details page (left over from ticket 07): agree who builds it; it needs the same "Add to list" button as search.
- Ticket 17 checks not confirmed yet: the camera button on a phone, an Amko receipt, and the remaining refusals in the [RLS checklist](../process/rls-checklist.md).
- The team works on one ticket at a time (no parallel tickets).
- Approved prices cannot be deleted from the app; a wrong approval must be fixed in the database.
- Test the review list by hand: as an Admin it shows the review pairs, as a regular user it shows none.
- Ticket 02's per-Store switch is postponed (see the [source policy](../decisions/scraper-source-policy.md)).
- Team: run future migrations only with the [Supabase CLI](../decisions/supabase-cli-migrations.md), never by hand. Each teammate who runs `npm run ingest` needs their own `scrapers/.env.local`.
- Ticket 06 (OCR spike) is merged (#9). PaddleOCR replaces Tesseract.js ([OCR engine](../decisions/ocr-engine.md)).
- Design system merged (#13, [decision](../decisions/design-system.md)): log in with a real account and the Admin page are still to try by hand. New screens use the shared components and tokens.
- Design follow-ups, each only with approval: an SVG version of the logo; delete the leftover Vite files (`public/favicon.svg`, `public/icons.svg`, `src/assets/`).

Scraper (see [the decision](../decisions/scraper-product-matching.md)):
- **Overdue:** all scraped prices were still from 2026-12-11 on 2026-12-20, so every scraped price on the compare screen shows "may be outdated". Run the scraper, `npm run ingest` and `npm run match` again.
- Full-category scraping and the 23 confirmed pairs are merged (#6). Next: refresh the default data folder with a normal `npm run scrape:all` (today's full data is only in `scrapers/data/full-test`).
- Ticket 02: terms and `robots.txt` are checked and recorded for Tropic, Amko and Bingo ([source policy](../decisions/scraper-source-policy.md)); the per-Store switch is postponed.
- After a new scrape: `npm run ingest`, then `npm run match`. Decide the review pairs in the Admin area, "Product matches" tab (ticket 13). 16 pairs are left after the 2026-12-11 review: 9 look like different products (not yet written as `notSame`), 5 need a shelf check because the Tropic name has no brand.
- Bingo has no comparable products online. Option under discussion: collect Bingo prices by hand (or from receipts) for the 56 Tropic + Amko matches, so all three chains can be compared.
- Optional: ask the FBiH Ministry of Trade for access to usporedicijene.ba data (prices with GTIN from all large chains).
- No Store shows barcodes, so `products.barcode` is empty except for barcodes Users type in (ticket 15). Optional, after the MVP: a barcode database API to fill it.
- Known gaps: "5+1" promo packs have no size, and the brand list is now the `brands` table (Admins add brands and spellings, see [the decision](../decisions/admin-brands.md)). After the next real `npm run match`, check that brands chosen by an Admin are kept.

Open items:
- The `profiles` migration was run by hand and is now marked as applied in the CLI migration history; nobody runs it again.
- The scraper's `service_role` has almost no rights on `profiles` (seen 2026-12-11). Not a problem: Admin screens use the logged-in Admin's session, not the secret key.
- Konzum has no web shop, only image-only PDF flyers (checked 2026-12-11); no usable price source yet.
- GitHub branch protection is configured but not enforced; the team follows the mandatory workflow in `CLAUDE.md` section 13.
- macOS is verified except the live scraper steps (see [cross-platform status](../process/cross-platform-status.md)). Linux is untested and not a team platform.
