---
type: Reference
title: Pending tasks and next steps
description: Tickets 03 to 11, the design system and the UI redesign are merged; ticket 14 waits for its pull request; next is ticket 15 or 16, one ticket at a time with approval.
source: ["user plan, 2026-12-04", "CLAUDE.md section 10", "scraper integration report, 2026-12-05", "Phase 1 requirements interview, 2026-12-07", "ticket 03 completed, 2026-12-10", "scraper full-category run, 2026-12-11", "match review approved by the user, 2026-12-11", "ticket 04 ingest run, 2026-12-11", "ticket 05 match run, 2026-12-11", "OCR spike results, 2026-12-12", "pull requests checked with gh, 2026-12-14", "ticket 08 done, 2026-12-14", "pull request #12 merged, git log, 2026-12-14", "design system work, 2026-12-14", "ticket 09 done, 2026-12-15", "ticket 10 done, 2026-12-15", "pull request #16 merged, git log, 2026-12-15", "ticket 11 done, 2026-12-15", "git log, pull request #17 merged, 2026-12-15", "UI redesign done on feature/ui-redesign, 2026-12-15", "pull request #18 merged, gh, 2026-12-16", "ticket 14 done, 2026-12-16"]
verified: 2026-12-16
timestamp: 2026-12-16
tags: [progress, next-steps]
---
# Pending tasks

Phase 1 (requirements) is approved. See [MVP requirements](../project/requirements.md) for the milestones. Work follows the 19 tickets in `.scratch/fening-mvp/issues/`, one approved ticket and one branch at a time. Ticket 01 (scraper onto `main`) is done. Ticket 03 (accounts and roles) is done. Ticket 04 (scraper ingest into Supabase) is done (pull request #7). Tickets 05 and 06 are merged (pull requests #8 and #9). Ticket 07 (search and categories) is merged (#10, #11) without its product details page. Ticket 08 (Guest list) is merged (#12). The design system is merged (#13). Ticket 09 (compare the list across Stores) is merged (#14). Ticket 10 (split-across-Stores suggestion) is merged (#16). Ticket 11 (named lists for Users) is merged (#17); its migration is applied to the shared database. The UI redesign is merged (#18, [design system](../decisions/design-system.md)). Ticket 14 (price submissions and Admin review) is done on branch `feature/price-submission`; its migration is applied to the shared database ([decision](../decisions/price-submissions.md)).

Next, with approval:
- The user pushes `feature/price-submission` and opens the pull request for ticket 14; a teammate approves it. Claude never merges.
- **After ticket 14 is merged:** whoever runs `npm run match` next must `git pull` `main` first. Older copies of `scrapers/match.ts` also match Listings made by approvals and could move them to another Product.
- UI redesign merged (#18): the logged-in home page and dark mode are still to check by hand.
- Redesign follow-ups, each only with approval: product photos in list rows (needs an image field in the list data), photos on the category tiles.
- Ticket 11 RLS checks 3 and 4 by hand (see the [RLS checklist](../process/rls-checklist.md)).
- Ticket 12 (save the Guest list after login) is unblocked; since ticket 11 the Guest list lasts only until the tab closes ([decision](../decisions/guest-list-session.md)).
- Product details page (left over from ticket 07): agree who builds it; it needs the same "Add to list" button as search.
- Next ticket: 15 (submit a new Product) or 16 (Admin price entry, needed for Konzum), both unblocked by 14 and using `listings.origin`. 13 (Admin match review screen) is unblocked too. The team works on one ticket at a time (no parallel tickets).
- Approved prices cannot be deleted from the app; a wrong approval must be fixed in the database.
- Data quality (found 2026-12-15, not fixed): the Riža category holds about 60 products that are not rice (chocolates, bars, plant drinks, baby food, dog food, Christmas lights, a face mask), because `scrapers/basket.ts` matches the word "riža" anywhere in a name and Tropic's search for "riza" returns them. Plan if approved: add exclude words, a test, `npm run match -- --dry-run`, then apply, with matching word rules in `src/lib/ostaloTypes.ts`. Other categories probably have the same kind of problem: scan their names the same way first. Do it on its own branch.
- Test the review list by hand: as an Admin it shows the review pairs, as a regular user it shows none.
- Ticket 02's per-Store switch is postponed (see the [source policy](../decisions/scraper-source-policy.md)).
- Team: run future migrations only with the [Supabase CLI](../decisions/supabase-cli-migrations.md), never by hand. Each teammate who runs `npm run ingest` needs their own `scrapers/.env.local`.
- Ticket 06 (OCR spike) is merged (#9). PaddleOCR replaces Tesseract.js ([OCR engine](../decisions/ocr-engine.md)).
- Design system merged (#13, [decision](../decisions/design-system.md)): log in with a real account and the Admin page are still to try by hand. New screens use the shared components and tokens.
- Design follow-ups, each only with approval: an SVG version of the logo; delete the leftover Vite files (`public/favicon.svg`, `public/icons.svg`, `src/assets/`).

Scraper (see [the decision](../decisions/scraper-product-matching.md)):
- **Before 2026-12-19:** all prices were checked on 2026-12-11, so after 7 days every price on the compare screen shows "may be outdated". Run the scraper, `npm run ingest` and `npm run match` again.
- Full-category scraping and the 23 confirmed pairs are merged (#6). Next: refresh the default data folder with a normal `npm run scrape:all` (today's full data is only in `scrapers/data/full-test`).
- Ticket 02: terms and `robots.txt` are checked and recorded for Tropic, Amko and Bingo ([source policy](../decisions/scraper-source-policy.md)); the per-Store switch is postponed.
- After a new scrape: `npm run ingest`, then `npm run match`. Until the Admin review screen exists (ticket 13), record decisions in `scrapers/mappings/confirmed.json` and run `npm run match -- --import-confirmed`; the review pairs are in `match_review_items`. 16 pairs are left after the 2026-12-11 review: 9 look like different products (not yet written as `notSame`), 5 need a shelf check because the Tropic name has no brand.
- Bingo has no comparable products online. Option under discussion: collect Bingo prices by hand (or from receipts) for the 56 Tropic + Amko matches, so all three chains can be compared.
- Optional: ask the FBiH Ministry of Trade for access to usporedicijene.ba data (prices with GTIN from all large chains).
- Optional, after the MVP: a barcode database API to fill the `barcode` field.
- Known gaps: "5+1" promo packs have no size, and the brand list in `scrapers/lib/brands.ts` is hand-made.

Open items:
- The `profiles` migration was run by hand and is now marked as applied in the CLI migration history; nobody runs it again.
- The scraper's `service_role` has almost no rights on `profiles` (seen 2026-12-11). Not a problem: Admin screens use the logged-in Admin's session, not the secret key.
- Konzum has no web shop, only image-only PDF flyers (checked 2026-12-11); no usable price source yet.
- GitHub branch protection is configured but not enforced; the team follows the mandatory workflow in `CLAUDE.md` section 13.
- macOS is verified except the live scraper steps (see [cross-platform status](../process/cross-platform-status.md)). Linux is untested and not a team platform.
