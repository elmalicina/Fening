---
type: Reference
title: Pending tasks and next steps
description: Tickets 03 and 04 are done; milestone M1 continues with ticket 05 (matching into Supabase), ticket by ticket with approval.
source: ["user plan, 2026-12-04", "CLAUDE.md section 10", "scraper integration report, 2026-12-05", "Phase 1 requirements interview, 2026-12-07", "ticket 03 completed, 2026-12-10", "scraper full-category run, 2026-12-11", "match review approved by the user, 2026-12-11", "ticket 04 ingest run, 2026-12-11"]
verified: 2026-12-11
timestamp: 2026-12-11
tags: [progress, next-steps]
---
# Pending tasks

Phase 1 (requirements) is approved. See [MVP requirements](../project/requirements.md) for the milestones. Work follows the 19 tickets in `.scratch/fening-mvp/issues/`, one approved ticket and one branch at a time. Ticket 01 (scraper onto `main`) is done. Ticket 03 (accounts and roles) is done. Ticket 04 (scraper ingest into Supabase) is done on branch `feature/creating-database1`.

Next, with approval:
- The user commits and opens the pull request for `feature/user-registration`; a teammate approves it. Claude never merges.
- Review and merge the documentation pull request (branch `docs/requirements`).
- The user commits and opens the pull request for `feature/creating-database1` (ticket 04); a teammate approves it.
- Next ticket: 05 (matching into Supabase: Products, match decisions, review items; import `confirmed.json` once). It unblocks 07 (search) and 13 (Admin match review). 06 (OCR spike) can run in parallel.
- Ticket 02's per-Store switch is postponed (see the [source policy](../decisions/scraper-source-policy.md)).
- Team: run future migrations only with the [Supabase CLI](../decisions/supabase-cli-migrations.md), never by hand. Each teammate who runs `npm run ingest` needs their own `scrapers/.env.local`.

Scraper (see [the decision](../decisions/scraper-product-matching.md)):
- Branch `feature/scraper-improvement` (full-category scraping and 23 confirmed pairs): the user commits and opens the pull request when ready. Then refresh the default data folder with a normal `npm run scrape:all` (today's full data is only in `scrapers/data/full-test`).
- Ticket 02: terms and `robots.txt` are checked and recorded for Tropic, Amko and Bingo ([source policy](../decisions/scraper-source-policy.md)); the per-Store switch is postponed.
- Until the Admin review screen exists (ticket 13), check the pairs in `scrapers/data/review-queue.json` and record answers in `scrapers/mappings/confirmed.json`; they are imported once into Supabase (ticket 05). After a new scrape, upload it with `npm run ingest`. 16 pairs are left after the 2026-12-11 review: 9 look like different products (not yet written as `notSame`), 5 need a shelf check because the Tropic name has no brand.
- Bingo has no comparable products online. Option under discussion: collect Bingo prices by hand (or from receipts) for the 56 Tropic + Amko matches, so all three chains can be compared.
- Optional: ask the FBiH Ministry of Trade for access to usporedicijene.ba data (prices with GTIN from all large chains).
- Optional, after the MVP: a barcode database API to fill the `barcode` field.
- Known gaps: "5+1" promo packs have no size, and the brand list in `scrapers/lib/brands.ts` is hand-made.

Open items:
- The `profiles` migration was run by hand and is now marked as applied in the CLI migration history; nobody runs it again.
- The scraper's `service_role` has almost no rights on `profiles` (seen 2026-12-11); Admin tickets may need a grant.
- Konzum has no web shop, only image-only PDF flyers (checked 2026-12-11); no usable price source yet.
- GitHub branch protection is configured but not enforced; the team follows the mandatory workflow in `CLAUDE.md` section 13.
- macOS is untested: the macOS teammate runs the checklist in [cross-platform status](../process/cross-platform-status.md). Linux is untested and not a team platform.
