# Fening grocery price scraper

Collects prices for 21 groups of groceries (milk, yogurt, kefir, cheese, cream, kajmak, eggs, bread, flour, sugar, salt, oil, rice, pasta, coffee, butter, water, chocolate, candy, biscuits, salty snacks) from three Bosnian supermarkets. It then works out which listings are the **same product** in different stores, so prices can be compared.

It is a separate Node.js tool. The React app does not import it, and it does not touch Supabase yet.

| Store | Source | How |
|---|---|---|
| Tropic | eshop.tropic.ba | public WooCommerce Store API |
| Amko | amkoshop.ba | the shop's own JSON API (anonymous token the shop page gets for itself, read with Playwright) |
| Bingo | bingotuzla.ba/trgovina | HTML pages via Playwright (only the few, mostly promo, items Bingo puts online) |

## Requirements

- Node.js 22.18+ or 23.6+ (the team uses Node 26). These versions run `.ts` files directly ("type stripping"), so no build step is needed.
- `npm install` (installs `playwright`, already in `package.json`).
- The Chromium browser for Playwright, once per computer (Windows and macOS):

  ```
  npx playwright install chromium
  ```

## Commands (run from the repo root)

| Command | What it does |
|---|---|
| `npm run scrape` | Scrape all stores into `scrapers/data/raw/<store>.json` |
| `npm run scrape:build` | Build `catalog.json` and `review-queue.json` from the raw files (no internet needed) |
| `npm run scrape:all` | Both of the above |
| `npm run ingest` | Upload the raw files to Supabase (Stores, Listings, Prices). See "Upload to Supabase" below |
| `npm run match` | Match the Listings in Supabase into Products. See "Matching in Supabase" below |
| `npm run brands:suggest` | Suggest brands for the Products that have none: reads Supabase, writes `scrapers/data/brand-suggestions.csv` (see "Brands") |
| `npm run brands:import` | Add the brands and spellings of a checked CSV file to the `brands` table (see "Brands") |
| `npm run test:scrapers` | Offline tests (no internet) |
| `npm run typecheck:scrapers` | TypeScript check of the scraper |

Options for `scrape` (put them after `--`):

```
npm run scrape -- tropic amko                 only these stores
npm run scrape -- --categories=mlijeko,jaja   only these basket categories
npm run scrape -- --limit=5                   max products per category per store (default: all of them)
npm run scrape -- --max-pages=1               max Bingo pages (default 30)
npm run scrape -- --delay=4000                pause between requests in ms (default 1500)
npm run scrape -- --images                    also download product images (off by default)
npm run scrape -- --out=test-run              write to scrapers/data/test-run instead
```

`scrape:build` also accepts `--out=...`. Paths come from the location of the scraper files, so the commands work from any folder.

Tropic and Amko read each category **page by page until the last page** (`lib/paging.ts`), so a normal run gets every product in the basket categories (a few thousand). The pause between requests stays, so a full run takes a few minutes. Use `--limit=5` for a quick test.

## Folder structure

```
scrapers/
  scrape.ts, build.ts   the two commands
  config.ts             folders, delays, timeouts, retries, matching thresholds
  basket.ts             the staple categories: store queries, name rules, attributes
  stores/               one file per supermarket + index.ts (the list of stores)
  lib/                  shared logic: http, size, normalize, brands, barcode, matching, catalog, io, images, runner
  mappings/confirmed.json   matches confirmed by people (committed to Git)
  test/                 tests + small fixture files
  data/                 everything generated (ignored by Git)
```

## Generated data (`scrapers/data/`, not in Git)

- `raw/<store>.json`: everything the store returned, including the original API object.
- `catalog.json`: the cleaned result, as table-like lists:
  - `stores`: id, name, url
  - `products`: the real item (`id`, name, brand, category, size, barcode or null, `listingIds`)
  - `listings`: one product in one store (`id` = `store:storeProductId`, `storeSku`, original name, url, category, attributes, `variantKey`, `productId`, `matchMethod`)
  - `prices`: price, regular price, sale, stock, price per kg/l/piece, time scraped
  - `categories`: counts per basket category
- `review-queue.json`: pairs the matcher was unsure about.
- `images/<store>/`: only with `--images`.

## How products are matched

There are two different ideas:

- **Same product** (`productId`): exactly the same item, the same brand, size, variant and pack. This is what price comparison uses.
- **Comparison group** (`variantKey`): similar, interchangeable items, for example "milk 2.8% UHT" of any brand.

Every listing goes through these steps, strongest first:

1. **Confirmed**: an entry in `mappings/confirmed.json`.
2. **Barcode**: same valid EAN/GTIN (8, 12, 13 or 14 digits with a correct check digit). Barcodes are always strings, so leading zeros survive. Store-internal codes (prefix 2xx) and store article codes (SKUs) are never used as barcodes, and a missing barcode is never invented. **No store provides barcodes today**, so this step is ready for a future barcode database.
3. **Exact name**: same category, brand, size, variant attributes and name words. The name is normalized first: lowercase, no č/ć/š/ž/đ, "0,5 kg" = "500 g", word order ignored.
4. **Fuzzy name**: same category, brand and size, and similar words. The similarity score (Dice) runs from 0 to 1. At or above `autoMatch` (0.90) the listings are linked. From `review` (0.70) up to 0.90 the pair goes to the review queue. The thresholds are in `config.ts`.
5. **Manual review**: unsure or conflicting pairs are never linked automatically.

Safety rules: an unknown brand or unknown size is never linked automatically. Different fat %, flavour, size or multipack keep listings apart. A fuzzy link never puts two listings of the same store into one product.

### Confirming or rejecting a match

Edit `mappings/confirmed.json`, using the ids from `review-queue.json`, then run `npm run scrape:build` again:

```json
{
  "sameAs":  [{ "listing": "tropic:186097", "sameAs": "amko:112635", "note": "checked on the shelf" }],
  "notSame": [{ "a": "tropic:300003", "b": "amko:112757", "note": "different blend" }]
}
```

### Brands

Brands are found from the list in `lib/brands.ts`. Add new brands and store spellings there (for example, Amko writes "Agrald" for Agragold). A brand that is not in the list is `null`, so it is not matched automatically.

To add many brands at once (instead of one by one in the Admin area):

1. `npm run brands:suggest` reads the Products without a brand and writes `scrapers/data/brand-suggestions.csv` (columns `brand,spelling,products,examples`; if your Excel puts everything in one column, add `--sep=";"`; `--min=5` keeps only brands found in at least 5 names, the default is 3). It only reads Supabase.
2. Open the file in Excel and delete the rows that are not brands (for example "mix" or "bijela"); fix a name if needed. Save as "CSV UTF-8", so č, ć, š, ž, đ stay.
3. `npm run brands:import -- scrapers/data/brand-suggestions.csv --dry-run` shows what would be added and which rows are skipped; without `--dry-run` it adds them. Tell the team first: the table is shared. It needs the migration `*_scraper_can_write_brands.sql`.
4. `npm run match -- --dry-run`, then `npm run match`, so the Products get their brands.

The import only adds (a brand, or a spelling for a brand that exists). It skips an empty spelling, one over 60 characters, and one that another brand already has, the same rules as the Admin "Brands" tab.

## Adding another supermarket

1. Create `stores/<id>.ts` that exports a `StoreScraper` (see `stores/types.ts`). Copy `tropic.ts` for an API, or `bingo.ts` for HTML pages.
2. Use `withRetry` / `fetchJson` from `lib/http.ts`, wait `options.http.delayMs` between requests, and set `barcode` only if the store really shows an EAN.
3. Add the store to the list in `stores/index.ts`.
4. If the store has search or categories, add its query to `sources` in `basket.ts`.
5. Check the site's terms and `robots.txt` first. Do not log in, solve CAPTCHAs or get around blocks.

## Reliability

- 20 s timeout per request. Up to 3 attempts, but only for network errors, 429 and 5xx. A refusal (401/403/404) is never retried.
- A failed category is skipped, and the rest of the store continues. A failed store keeps its previous raw file, and the other stores continue. The command then ends with exit code 1.
- Records without id, name or valid price are skipped with a warning. Duplicates are merged.
- Files are written to `*.tmp` first and then renamed, so a crash never leaves a half-written file.

## Current limitations

- No barcodes from any store, so matching is by name only for now.
- The brand list is hand-made, so new brands need adding. About 75% of categorised listings have a known brand.
- "5+1" promo packs and some names without a size (e.g. "Hljeb Manja mix") get no package size.
- Product ids are based on the first listing id of a product. They stay the same between runs on the same data, but can change if that listing disappears from the store.
- Bingo only publishes a few items online.
- Store websites change. When a scraper breaks, its store fails with a clear message and the old data is kept.
- macOS: the code uses only cross-platform Node APIs, but it has only been run on Windows so far.

## Upload to Supabase (ticket 04)

`npm run ingest` reads `raw/<store>.json` and uploads it to Supabase. It never scrapes; run `npm run scrape` first.

- Every product becomes a **Listing** (unique per store and shop product id), even if it is not matched to a Product yet. Matching is a separate step (ticket 05).
- A **Price** row is added only when the price, regular price or sale status changed. Otherwise only the Listing's `last_checked_at` moves.
- Files older than what is already in Supabase are skipped. Running the same files twice adds nothing.
- Tables, view and security rules: `supabase/migrations/20261211120000_create_stores_listings_prices.sql`.

Setup, once per computer: copy `scrapers/.env.example` to `scrapers/.env.local` and fill in `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (get them privately from a teammate). The secret key skips all security rules: never commit it, never put it in a `VITE_` variable or the React app.

```
npm run ingest -- --dry-run             only read Supabase and print what would change (writes nothing)
npm run ingest                          upload scrapers/data/raw
npm run ingest -- --from=full-test      upload scrapers/data/full-test/raw instead
npm run ingest -- tropic amko           only these stores
```

Still open: the per-store scraper on/off switch (ticket 02) is postponed, so every store with a raw file is uploaded. Matching is the next step (below); barcodes from a barcode database only need to fill `barcode` in the raw data.

## Matching in Supabase (ticket 05)

`npm run match` reads all Listings and Admin match decisions from Supabase, runs the same matcher as `scrape:build` (`lib/matching.ts`), and saves the result. It never scrapes and can be re-run at any time.

- Every Listing gets a **Product** (`listings.product_id`); Listings that match nothing get a product of their own.
- **Product ids stay the same between runs**: a group keeps the product its Listings already have, new products are only created for new groups, and products are never deleted (shopping lists will point to them). Logic and tests: `lib/products.ts`, `test/products.test.ts`.
- **Decisions** (`match_decisions`, "same" or "not_same") always win over the matcher, and a decided pair is never put on the review list again.
- **Review list** (`match_review_items`): uncertain pairs (score 0.70 to 0.90, unknown brand, conflicts) for Admins. It is the only thing refreshed on each run.
- Tables and security rules: `supabase/migrations/20261211150000_create_products_and_matching.sql`.

```
npm run match -- --dry-run             only read Supabase and print what would change
npm run match                          match and save
npm run match -- --import-confirmed    first copy new pairs from mappings/confirmed.json into match_decisions (pairs already there are skipped)
```

After every new scrape: `npm run scrape`, then `npm run ingest`, then `npm run match`. The 23 pairs of `confirmed.json` were imported on 2026-12-11. Until the Admin review screen exists (ticket 13), record new decisions in `confirmed.json` and run `npm run match -- --import-confirmed`; after that, Admins decide in the app.
