---
type: Reference
title: Pending tasks and next steps
description: Remaining Phase 0 verification and the start of Phase 1; each needs approval.
source: ["user plan, 2026-12-04", "CLAUDE.md section 10", "scraper integration report, 2026-12-05"]
verified: 2026-12-05
timestamp: 2026-12-05
tags: [progress, next-steps]
---
# Pending tasks

Phase 0 is complete. Next, with approval:

Phase 1: requirements gathering with Grill With Docs. See [overview](../project/fening-overview.md). No feature development before the requirements are approved.

Open items:
- GitHub branch protection is configured but not enforced; the team follows the mandatory workflow in `CLAUDE.md` section 13. Collaborators are already added.
- macOS is untested: the macOS teammate runs the checklist in [cross-platform status](../process/cross-platform-status.md). Linux is untested and not a team platform.

Scraper (see [the decision](../decisions/scraper-product-matching.md)):
- A teammate reviews the `feature/scraper-integration` pull request. Nobody merges it without approval.
- Check the pairs in `scrapers/data/review-queue.json` and record the answers in `scrapers/mappings/confirmed.json`.
- Decide the Supabase table design before the scraper is connected to the database.
- Optional, from the user: a barcode database API to fill the `barcode` field.
- Known gaps: "5+1" promo packs have no size, and the brand list in `scrapers/lib/brands.ts` is hand-made.
