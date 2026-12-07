---
type: Decision
title: Ingest listings first, match separately
description: Scraped listings are stored in Supabase before matching; matching never deletes them.
source: ["team decision, 2026-12-07"]
verified: 2026-12-07
timestamp: 2026-12-07
tags: [scraper, database, matching, decision]
---
# Ingest first, match separately

- Supabase is the single source of truth.
- **Ingest:** every scraped Listing is stored first, matched or not, with its original name, Store, the shop's product id, price, barcode (if any) and other attributes.
- **Match:** a separate TypeScript step links confident matches to a Product and sends uncertain pairs to the Admin review queue.
- Confirmed and rejected decisions are stored in Supabase and reused by later runs. `scrapers/mappings/confirmed.json` is imported once.
- Listings and their price history are independent of matching decisions and are never deleted because of them. A Listing may therefore have no Product; such Listings are hidden from search and comparison until matched.

**Why:** a wrong match can be fixed later without losing data, and the tested TypeScript matching code is reused instead of rewritten in SQL.
