---
type: Decision
title: Scraper reads every page of a category
description: Tropic and Amko are read page by page until the last page instead of the first 25 products per category.
source: ["conversation approval, 2026-12-11", "live run into scrapers/data/full-test, 2026-12-11", "scrapers/lib/paging.ts"]
verified: 2026-12-11
timestamp: 2026-12-11
tags: [scraper, decision, matching]
---
# Scraper reads every page of a category

- Tropic and Amko read each basket category **page by page until the last page** (shared helper `scrapers/lib/paging.ts`). `--limit` is optional; without it everything is taken. Bingo is unchanged (its whole shop is 2 pages).
- Tropic asks for **50 products per request**: with 100, its server sometimes took longer than the 20 s timeout and whole categories were skipped. It sorts by title so the order stays stable while paging.
- Amko uses `page` in the request and stops on `last: true` in the answer.
- Safety net: at most 100 pages per category (`MAX_PAGES_PER_CATEGORY` in `scrapers/config.ts`). The 1.5 s pause and retry rules are unchanged.

**Why:** with 25 per category the same product was rarely fetched from two stores, so only 15 products could be compared.

**Result of the first full run (2026-12-11):** 3,261 listings (Tropic 2,947, Amko 285, Bingo 29), 34 products matched across two stores (all Tropic + Amko), 38 pairs in the review queue, 57 comparison groups in 2+ stores. A full run takes a few minutes. Amko has only 285 products in these categories, so it limits how many matches are possible. After 23 pairs were confirmed by hand the same day, 56 products are comparable (see [completed tasks](../tasks/completed-tasks.md), item 15).
