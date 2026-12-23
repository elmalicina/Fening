---
type: Decision
title: Konzum removed, three Stores
description: Fening compares Bingo, Amko and Tropic only; the Konzum Store and its test data were deleted.
source: ["user decision, 2026-12-23", "Konzum rows counted read-only in the shared database, 2026-12-23"]
verified: 2026-12-23
timestamp: 2026-12-23
tags: [stores, database]
---
# Konzum removed

**Decision (2026-12-23):** the team will not use Konzum. Fening compares three Stores: Bingo, Amko and Tropic.

**Why:** Konzum has no web shop to scrape (only image-only flyers, see [source policy](scraper-source-policy.md)), so it depended fully on hand-entered prices. A Store that is almost always "No prices yet" makes every comparison look incomplete.

**How:** migration `20261223204039_remove_konzum.sql` deletes, in foreign-key order, Konzum's submissions, receipts, receipt aliases, prices, match history and Listings, then the Products sold only at Konzum (unless a list or submission still uses them), then the Store. Before deleting it stops if a Konzum receipt photo is still in Storage, because SQL cannot delete files. Counted before: 3 Listings, 3 Prices, 8 submissions, 2 receipts without photos, 2 Konzum-only Products, all test data.

- This is the one exception to "Products are never deleted" (ticket 05).
- Code: the receipt reader no longer looks for "KONZUM"; tests use other Stores; the Set price text names no Store. The Konzum receipt sample in `docs/ocr-samples/` stays: tests use it to check the receipt reader.
- Admin price entry and user submissions still work for any Store without a scraped price for a Product.
