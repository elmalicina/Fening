// Upload scraped data (<data>/raw/<store>.json) into Supabase (ticket 04).
// It does NOT scrape: run `npm run scrape` first, then this.
//
// Usage (from the repo root):
//   npm run ingest                          all stores from scrapers/data/raw
//   npm run ingest -- --from=full-test      read scrapers/data/full-test/raw instead
//   npm run ingest -- tropic amko           only these stores
//   npm run ingest -- --dry-run             only read Supabase and say what would change
//
// Needs scrapers/.env.local with SUPABASE_URL and SUPABASE_SECRET_KEY
// (copy scrapers/.env.example). The secret key skips all security rules:
// never commit it, never put it in a VITE_ variable or in the React app.

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { resolveOutDir, SCRAPER_DIR } from './config.ts';
import { chunk, notOlderThanStored, planPriceRows, toListingRow, type PriceValues, type StoredListing } from './lib/ingest.ts';
import { readJson } from './lib/io.ts';
import { cleanRecords } from './lib/runner.ts';
import { STORE_SCRAPERS } from './stores/index.ts';
import type { RawProduct } from './stores/types.ts';

const BATCH = 500; // rows per write request
const READ_PAGE = 1000; // Supabase returns at most 1000 rows per read
const ID_BATCH = 200; // listing ids per "in (...)" filter, keeps the URL short

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(2);
}

// ---- 1. Options -------------------------------------------------------------
const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    from: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
});
const dryRun = flags['dry-run'];

let dataDir: string;
try {
  dataDir = resolveOutDir(flags.from);
} catch (e) {
  fail((e as Error).message);
}

const known = STORE_SCRAPERS.map((s) => s.id);
const unknown = positionals.filter((id) => !known.includes(id));
if (unknown.length) fail(`unknown store: ${unknown.join(', ')}. Known: ${known.join(', ')}`);
const storeIds = positionals.length ? positionals : known;

// ---- 2. Secret key from scrapers/.env.local ---------------------------------
const envFile = path.join(SCRAPER_DIR, '.env.local');
try {
  process.loadEnvFile(envFile);
} catch {
  fail('scrapers/.env.local not found. Copy scrapers/.env.example to scrapers/.env.local and fill in the values.');
}
const url = (process.env.SUPABASE_URL ?? '').trim();
const key = (process.env.SUPABASE_SECRET_KEY ?? '').trim();
if (!url || !key) fail('SUPABASE_URL and SUPABASE_SECRET_KEY must both be set in scrapers/.env.local.');

// The publishable key cannot write (RLS blocks it), so stop early with a clear message.
function isSecretKey(k: string): boolean {
  if (k.startsWith('sb_secret_')) return true;
  try {
    return JSON.parse(Buffer.from(k.split('.')[1], 'base64url').toString()).role === 'service_role';
  } catch {
    return false;
  }
}
if (!isSecretKey(key)) fail('SUPABASE_SECRET_KEY is not a secret key (it must start with sb_secret_). Never use it in the app.');

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

// ---- 3. Database helpers ----------------------------------------------------

/** Every Listing of one Store that is already in the database. */
async function storedListings(client: SupabaseClient, storeId: string): Promise<Map<string, StoredListing>> {
  const stored = new Map<string, StoredListing>();
  for (let from = 0; ; from += READ_PAGE) {
    const { data, error } = await client
      .from('listings')
      .select('id, external_id, last_checked_at')
      .eq('store_id', storeId)
      .order('id')
      .range(from, from + READ_PAGE - 1);
    if (error) throw new Error(`reading listings: ${error.message}`);
    for (const row of data) stored.set(row.external_id, { id: row.id, last_checked_at: row.last_checked_at });
    if (data.length < READ_PAGE) return stored;
  }
}

/** Newest stored price of each of these Listings. */
async function latestPrices(client: SupabaseClient, listingIds: number[]): Promise<Map<number, PriceValues>> {
  const latest = new Map<number, PriceValues>();
  for (const ids of chunk(listingIds, ID_BATCH)) {
    const { data, error } = await client
      .from('latest_prices')
      .select('listing_id, price, regular_price, on_sale')
      .in('listing_id', ids);
    if (error) throw new Error(`reading latest prices: ${error.message}`);
    for (const row of data) {
      latest.set(row.listing_id, {
        price: Number(row.price),
        regular_price: row.regular_price === null ? null : Number(row.regular_price),
        on_sale: row.on_sale,
      });
    }
  }
  return latest;
}

// ---- 4. Ingest one Store ----------------------------------------------------
interface StoreSummary {
  store: string;
  read: number;
  skippedOlder: number;
  newListings: number;
  updatedListings: number;
  newPrices: number;
  unchangedPrices: number;
}

async function ingestStore(storeId: string, products: RawProduct[]): Promise<StoreSummary> {
  const stored = await storedListings(db, storeId);
  const fresh = notOlderThanStored(products, stored);
  const newCount = fresh.filter((p) => !stored.has(p.id)).length;

  // Save the Listings (insert new ones, update known ones) and get their ids.
  const listingIds = new Map<string, number>();
  if (dryRun) {
    // Nothing is written: known Listings keep their id, new ones get a
    // temporary negative id (they have no price yet, so they count as new).
    let temp = -1;
    for (const p of fresh) listingIds.set(p.id, stored.get(p.id)?.id ?? temp--);
  } else {
    for (const group of chunk(fresh.map(toListingRow), BATCH)) {
      const { data, error } = await db
        .from('listings')
        .upsert(group, { onConflict: 'store_id,external_id' })
        .select('id, external_id');
      if (error) throw new Error(`saving listings: ${error.message}`);
      for (const row of data) listingIds.set(row.external_id, row.id);
    }
  }

  // Add a Price row only where something changed.
  const knownIds = [...listingIds.values()].filter((id) => id > 0);
  const { rows, unchanged } = planPriceRows(fresh, listingIds, await latestPrices(db, knownIds));
  if (!dryRun) {
    for (const group of chunk(rows, BATCH)) {
      // ignoreDuplicates: if the same observation is somehow sent twice, skip it.
      const { error } = await db
        .from('prices')
        .upsert(group, { onConflict: 'listing_id,source,observed_at', ignoreDuplicates: true });
      if (error) throw new Error(`saving prices: ${error.message}`);
    }
  }

  return {
    store: storeId,
    read: products.length,
    skippedOlder: products.length - fresh.length,
    newListings: newCount,
    updatedListings: fresh.length - newCount,
    newPrices: rows.length,
    unchangedPrices: unchanged,
  };
}

// ---- 5. Run -----------------------------------------------------------------
console.log(`Reading from: ${path.join(dataDir, 'raw')}${dryRun ? '  (dry run: nothing is written)' : ''}`);
const summaries: StoreSummary[] = [];
let failed = false;
for (const storeId of storeIds) {
  const file = path.join(dataDir, 'raw', `${storeId}.json`);
  if (!fs.existsSync(file)) {
    console.log(`  - ${storeId}: no file, skipped`);
    continue;
  }
  try {
    const { products, skipped } = cleanRecords(await readJson<RawProduct[]>(file));
    for (const s of skipped) console.warn(`  ! skipped ${s}`);
    if (products.some((p) => p.store !== storeId)) throw new Error(`${file} contains products of another store`);
    console.log(`Ingesting ${storeId} (${products.length} products)...`);
    summaries.push(await ingestStore(storeId, products));
  } catch (e) {
    // One Store failing does not stop the others.
    failed = true;
    console.error(`  ✗ ${storeId} failed: ${(e as Error).message}`);
  }
}

console.log(`\nSummary${dryRun ? ' (dry run, nothing written)' : ''}:`);
for (const s of summaries) {
  console.log(
    `  ✓ ${s.store.padEnd(7)} ${s.read} read | listings: ${s.newListings} new, ${s.updatedListings} updated` +
      `${s.skippedOlder ? `, ${s.skippedOlder} older than stored (skipped)` : ''} | prices: ${s.newPrices} added, ${s.unchangedPrices} unchanged`,
  );
}
if (failed) process.exitCode = 1;
