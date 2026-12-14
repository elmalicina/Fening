---
type: Reference
title: Pending tasks and next steps
description: Tickets 03, 04, 05 and 06 and the design system are done; next is ticket 07 (search), one ticket at a time with approval.
source: ["design system work, 2026-12-14", "user plan, 2026-12-04", "CLAUDE.md section 10", "scraper integration report, 2026-12-05", "Phase 1 requirements interview, 2026-12-07", "ticket 03 completed, 2026-12-10", "scraper full-category run, 2026-12-11", "match review approved by the user, 2026-12-11", "ticket 04 ingest run, 2026-12-11", "ticket 05 match run, 2026-12-11", "OCR spike results, 2026-12-12"]
verified: 2026-12-14
timestamp: 2026-12-14
tags: [progress, next-steps]
---
# Pending tasks

Phase 1 (requirements) is approved. See [MVP requirements](../project/requirements.md) for the milestones. Work follows the 19 tickets in `.scratch/fening-mvp/issues/`, one approved ticket and one branch at a time. Ticket 01 (scraper onto `main`) is done. Ticket 03 (accounts and roles) is done. Ticket 04 (scraper ingest into Supabase) is done (pull request #7). Ticket 05 (matching into Supabase) is done on branch `feature/matching-products`.

Next, with approval:
- The user commits and opens the pull request for `feature/user-registration`; a teammate approves it. Claude never merges.
- Review and merge the documentation pull request (branch `docs/requirements`).
- The user commits and opens the pull request for `feature/matching-products` (ticket 05); a teammate approves it.
- Next ticket: 07 (price-free search, categories and product details), now unblocked by 03 and 05. 13 (Admin match review screen) is unblocked too. The team works on one ticket at a time (no parallel tickets).
- Test the review list by hand: as an Admin it shows the review pairs, as a regular user it shows none.
- Ticket 02's per-Store switch is postponed (see the [source policy](../decisions/scraper-source-policy.md)).
- Team: run future migrations only with the [Supabase CLI](../decisions/supabase-cli-migrations.md), never by hand. Each teammate who runs `npm run ingest` needs their own `scrapers/.env.local`.
- Ticket 06 (OCR spike, branch `feature/OCR-test`) is done: pull request open, waiting for a teammate's approval. PaddleOCR replaces Tesseract.js ([OCR engine](../decisions/ocr-engine.md)).
- Design system (branch `feature/frontend`, [decision](../decisions/design-system.md)): the user commits and opens the pull request; a teammate approves it. Before that, try log in with a real account and the Admin page by hand. New screens (search details, lists, compare) use the shared components and tokens; the compare screen adds the total panel and store rows.
- Design follow-ups, each only with approval: an SVG version of the logo; delete the leftover Vite files (`public/favicon.svg`, `public/icons.svg`, `src/assets/`).

Scraper (see [the decision](../decisions/scraper-product-matching.md)):
- Branch `feature/scraper-improvement` (full-category scraping and 23 confirmed pairs): the user commits and opens the pull request when ready. Then refresh the default data folder with a normal `npm run scrape:all` (today's full data is only in `scrapers/data/full-test`).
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
- macOS is untested: the macOS teammate runs the checklist in [cross-platform status](../process/cross-platform-status.md). Linux is untested and not a team platform.
