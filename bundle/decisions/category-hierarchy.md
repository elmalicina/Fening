---
type: Decision
title: Two-level categories
description: Main categories and subcategories, defined from the start; a subcategory is a real category id shared by the app, the database and the scraper.
source: ["sweets and dairy subcategories scraped, user approval, 2026-12-24", "scrapers/basket.ts, scrapers/test/sweets-and-dairy.test.ts", "user requests and approval, 2026-12-18", "src/lib/categories.ts", "supabase/migrations/20261218180000_widen_new_category_list.sql", "scrapers/test/categories.test.ts"]
verified: 2026-12-24
timestamp: 2026-12-24
tags: [categories, search, scraper, supabase, decision]
---
# Two-level categories

- Search, the Home tiles and the "Submit a new product" form use **10 main categories** (Mliječni proizvodi, Jaja, Meso i mesne prerađevine, Voće i povrće, Pekarski proizvodi i žitarice, Osnovne namirnice, Pića, Slatkiši i grickalice, Kućne potrepštine, Ostalo) with 47 **subcategories**. All standard supermarket subcategories exist from the start, also those without products yet (for example Sir, Kajmak, Čišćenje). The list is in `src/lib/categories.ts`.
- A subcategory is a **real category id**, saved on the Product (`products.category`). A product added through the form is filed exactly where the User chose (a Gouda under Sir), with no keyword guessing. "Razno" is saved as `ostalo`.
- Search shows the main categories first, then the subcategories of the chosen one; a main category with one subcategory (Jaja) opens its products directly. Old links like `/search?category=kafa` still work.
- **Older products** that the scraper put into `ostalo` are still found by the word rules in `src/lib/ostaloTypes.ts`: each subcategory lists the types (`legacyTypes`) that belong to it. A test checks that every type is placed exactly once.
- **Database:** `price_submissions.new_category` accepts only the listed ids. Migration `20261218180000_widen_new_category_list.sql` widened the list to all 47 (applied with the [Supabase CLI](supabase-cli-migrations.md) on 2026-12-18). **A new subcategory needs a new migration** that adds its id.

## Scraper

- The scraper (`scrapers/basket.ts`) fetches only the categories listed there, each with a source per Store (Tropic: category id or search term; Amko: merchandise group code). A product is classified by the category's `match` and `exclude` patterns, preferring the category the Store listed it under; a product the Store files under a category but whose name lacks the keyword is trusted. What matches nothing becomes `ostalo`.
- 21 categories are scraped: the 13 original ones and, since 2026-12-24, Čokolada, Bombone i žvake, Keksi i kolači, Slane grickalice (Slatkiši i grickalice) and Sir, Pavlaka i vrhnje, Kajmak, Kefir i surutka (Mliječni proizvodi). The others are marked `scraped: false` in `categories.ts`.
- **One category can have several sources.** `category` (Tropic) and `group` (Amko) in `basket.ts` take one value or a list (`asList`): chocolate reads four Tropic categories and six Amko groups. Tropic's API also returns products that are out of stock, so each category has about twice as many products as the shop's own count (4,944 products for the eight new categories on 2026-12-24).
- **Kajmak and kefir have no Amko group of their own:** Amko files kajmak with cream (04.02.02.) and kefir with yogurt (04.01.02.), so they are told apart by name. The same happens to cheese found in the cream group.
- **The rules were tried on every product of the new Tropic categories and on the Amko groups before the first real scrape:** more than 95% land in the category the shop listed them under; the rest are mostly chocolate or candy filed with biscuits, which is fine. They also moved 106 already stored products out of `ostalo` (24 sugar-free chocolates, sugar-free candy and biscuits, kefir, cream for coffee), and none out of another category. A name that fits two categories goes to the one the shop listed it under; without a listing (Bingo) the first in `basket.ts` wins, so biscuits and snacks come before chocolate, and milk before all of them (a chocolate milk stays milk).
- The old word rules in `ostaloTypes.ts` are kept: after `npm run match` no Product is left for them, and they still catch a submitted Product with such a name.
- **To scrape a new subcategory** (for example Sir): add a category with the same id to `basket.ts` (sources for Tropic and Amko, `match`, `exclude`, attributes), set it as scraped in `categories.ts`, add tests, run `npm run match -- --dry-run`, and apply only with approval. Then delete its word rule in `ostaloTypes.ts` (the old products move after `npm run match`). Add one category at a time. The Store category ids and group codes must still be looked up on the Stores' sites.
- `scrapers/test/categories.test.ts` fails when the app and `basket.ts` disagree, so the two cannot drift apart.

**Why:** the user wanted a standard supermarket structure and one that does not need redesigning when more products are scraped. Making each subcategory a real id keeps search, the form, the database and the scraper consistent.
