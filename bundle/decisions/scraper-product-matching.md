---
type: Decision
title: Grocery scraper integration and hybrid product matching
description: Why the scraper is a separate TypeScript tool and how it decides that two store listings are the same product.
source: ["scrapers/README.md", "scrapers/lib/matching.ts", "user approvals, 2026-12-05", "package pictures of five wrong matches, 2026-12-24"]
verified: 2026-12-24
timestamp: 2026-12-24
tags: [scraper, matching, barcode, supabase-later]
---
# Scraper integration and product matching

Approved by the user on 2026-12-05. Details and commands: `scrapers/README.md`.

- **Separate tool:** the scraper lives in `scrapers/`, runs in Node.js, and the React app never imports it. It writes local JSON (`scrapers/data/`, ignored by Git); `npm run ingest` and `npm run match` copy the data and the matching result into Supabase (tickets 04 and 05).
- **TypeScript without new tools:** Node 22.18+/23.6+ runs `.ts` directly. Tests use the built-in `node:test`. The only new dependency is `playwright` (Chromium for Amko and Bingo).
- **Matching order:** confirmed mapping (`scrapers/mappings/confirmed.json`, committed) → valid EAN/GTIN barcode → exact name key → fuzzy name (Dice score, auto ≥ 0.90, review ≥ 0.70, set in `scrapers/config.ts`) → manual review queue.
- **Safety rules:** an unknown brand or size never auto-matches. Different attributes, sizes or multipacks stay apart. A fuzzy link never merges two listings of one store.
- **Barcodes:** they are strings (leading zeros kept), optional and never invented. Store SKUs are not barcodes. No store provides barcodes today, so matching is by name for now. The user may later provide a barcode database API, which only has to fill the `barcode` field.
- **Names are not proof (2026-12-24):** compare the package pictures in the web shops before confirming a pair. Amko names can leave out the type ("Riža dugo zrno Tak" is the semi-cooked one), and Tropic calls its Barilla pipe rigate no. 91 "mini pipe rigate". Equal names are linked automatically; a saved "not the same" decision stops that. A saved decision can only be changed with a migration.
- **Exact product vs. similar products:** `productId` means the same item. `variantKey` groups interchangeable items. They are kept separate.
- **Politeness:** pauses between requests, at most 3 attempts, and only for temporary errors. A refusal (401/403/404) is never retried, and protections are never bypassed.
- **In Supabase (2026-12-11):** `npm run match` runs this same matcher on the Listings in Supabase. Decisions live in `match_decisions` (the 23 `confirmed.json` pairs were imported), product ids stay stable between runs, and uncertain pairs go to `match_review_items`. See `scrapers/README.md`.
- **Earlier plan:** the `catalog.json` lists (`stores`, `products`, `listings`, `prices`) are shaped for future Supabase tables. How they reach Supabase was decided on 2026-12-07: see [ingest then match](ingest-then-match.md) and [MVP requirements](../project/requirements.md) (tickets 04 and 05).
