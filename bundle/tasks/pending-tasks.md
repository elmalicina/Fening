---
type: Reference
title: Pending tasks and next steps
description: Phase 1 is complete (requirements, spec, tickets); next is milestone M1, ticket by ticket with approval.
source: ["user plan, 2026-12-04", "CLAUDE.md section 10", "scraper integration report, 2026-12-05", "Phase 1 requirements interview, 2026-12-07", "OCR spike results, 2026-12-12"]
verified: 2026-12-12
timestamp: 2026-12-12
tags: [progress, next-steps]
---
# Pending tasks

Phase 1 (requirements) is approved. See [MVP requirements](../project/requirements.md) for the milestones. Work follows the 19 tickets in `.scratch/fening-mvp/issues/`, one approved ticket and one branch at a time. Ticket 01 (scraper onto `main`) is done.

Next, with approval:
- Review and merge the documentation pull request (branch `docs/requirements`).
- Decide the work split, then start the tickets with no open blockers: 02 (source check and scraper switches), 03 (accounts and roles).
- Ticket 06 (OCR spike, branch `feature/OCR-test`) is done: commit and open a pull request. PaddleOCR replaces Tesseract.js ([OCR engine](../decisions/ocr-engine.md)).

Scraper (see [the decision](../decisions/scraper-product-matching.md)):
- Ticket 02: check and record each source's terms and `robots.txt` ([source policy](../decisions/scraper-source-policy.md)).
- Until the Admin review screen exists (ticket 13), check the pairs in `scrapers/data/review-queue.json` and record answers in `scrapers/mappings/confirmed.json`; they are imported once into Supabase (ticket 05).
- Optional, after the MVP: a barcode database API to fill the `barcode` field.
- Known gaps: "5+1" promo packs have no size, and the brand list in `scrapers/lib/brands.ts` is hand-made.

Open items:
- Konzum price source not found yet.
- GitHub branch protection is configured but not enforced; the team follows the mandatory workflow in `CLAUDE.md` section 13.
- macOS is untested: the macOS teammate runs the checklist in [cross-platform status](../process/cross-platform-status.md). Linux is untested and not a team platform.
