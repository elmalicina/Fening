---
type: Reference
title: Pending tasks and next steps
description: Phase 1 is complete (requirements, spec, tickets); next is milestone M1, ticket by ticket with approval.
source: ["user plan, 2026-12-04", "CLAUDE.md section 10", "Phase 1 requirements interview, 2026-12-07"]
verified: 2026-12-07
timestamp: 2026-12-07
tags: [progress, next-steps]
---
# Pending tasks

Phase 1 (requirements) is approved. See [MVP requirements](../project/requirements.md) for the milestones. Every task still needs approval before it starts.

Work follows the 19 tickets in `.scratch/fening-mvp/issues/`, one approved ticket and one branch at a time.

Next, with approval:
- Review and merge the documentation pull request (branch `docs/requirements`).
- Decide the work split, then start the tickets with no blockers: 01 (scraper onto `main`), 03 (accounts and roles), 06 (OCR spike).
- Ticket 02: check and record each scraping source's terms and `robots.txt` ([source policy](../decisions/scraper-source-policy.md)).

Open items:
- Konzum price source not found yet.
- GitHub branch protection is configured but not enforced; the team follows the mandatory workflow in `CLAUDE.md` section 13.
- macOS is untested: the macOS teammate runs the checklist in [cross-platform status](../process/cross-platform-status.md). Linux is untested and not a team platform.
