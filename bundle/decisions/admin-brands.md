---
type: Decision
title: Brands table and Admin brand tabs
description: Known brands live in a Supabase table; Admins fill in missing brands and add spellings, and the matcher keeps what they chose.
source: ["ticket 20", "user approval and manual tests, 2026-12-19", "supabase/migrations/20261219144303_add_brands_table.sql", "supabase/migrations/20261219152223_product_brand_source.sql", "pull requests #28 and #29, gh, 2026-12-19"]
verified: 2026-12-19
timestamp: 2026-12-19
tags: [brands, admin, matching, supabase, decision]
---
# Brands table and Admin brand tabs

- **Brands are data, not code.** The list moved from `scrapers/lib/brands.ts` into the `brands` table (72 rows filled by the migration). Each brand has a name and its **spellings** (`aliases`), the ways it is written in Store names. `npm run match` reads the table; `brands.ts` is no longer the source. A dry run after the move showed 0 products changed.
- **Matching rule.** The longest spelling found in a Product name wins; a tie goes to the brand with the lower id. A spelling can belong to one brand only (the Admin screen refuses a second one).
- **Admins choose, the matcher obeys.** `products.brand_source` is `auto` (the matcher decides), `admin` (an Admin picked the brand) or `none` ("no brand, on purpose", for example fruit and vegetables). `npm run match` never changes a Product whose source is `admin` or `none`.
- **Admin area, two tabs.**
  - *Missing brands*: Products without a brand and not yet decided. Each card shows the picture (click to enlarge), suggestions from the name, a brand box (a new brand is added when the name is not in the list) and "No brand, on purpose". A filter and "Show more" page through the list.
  - *Brands*: every brand with its spellings and an "Add spelling" box. A spelling is refused when it is empty, over 60 characters, already in the brand, or already in another brand. After saving, the screen shows about how many product names contain it. The new spelling reaches Products at the next `npm run match`.
- **Bulk import (2026-12-25).** For thousands of Products at once there are two commands in `scrapers/`. `npm run brands:suggest` reads the Products without a brand and writes `scrapers/data/brand-suggestions.csv`; most stores write the brand after the size ("Cips original 40 gr Pringles"), so the words after the last size are the candidate, and the file shows how many names have it. A person opens it in Excel and deletes the rows that are not brands. `npm run brands:import -- <file> [--dry-run]` adds the brands and spellings with the same rules as the *Brands* tab (a spelling belongs to one brand, at most 60 characters) and never deletes or renames. The `scrapers/` key could only read the table, so the migration `20261225110804_scraper_can_write_brands.sql` lets it add a brand and change spellings (nothing else). Afterwards `npm run match` gives the brands to the Products. Code: `scrapers/lib/brandSuggest.ts`, `scrapers/lib/brandImport.ts`, tests `brand-suggest.test.ts` and `brand-import.test.ts`.
- **Known limits.** Two Admins editing one brand at the same second can lose a spelling (the app reads the list, adds one and writes it back). The count shown after saving counts names that contain the letters, the matcher compares whole words, so the real number can be lower.
- **Where it lives.** `src/lib/brands.ts` (pure checks, tested), `src/lib/brandAdmin.ts` (database access), `src/components/MissingBrands.tsx`, `src/components/BrandSpellings.tsx`, `src/components/ZoomableImage.tsx`, `scrapers/lib/brandRows.ts` (table rows to matcher). RLS is in the [RLS checklist](../process/rls-checklist.md).
