import { parseArgs } from 'node:util';
import type { SupabaseClient } from '@supabase/supabase-js';
import { MAPPINGS_FILE } from './config.ts';
import { brandsFromRows, type BrandRow } from './lib/brandRows.ts';
import { buildCatalog, readMappings } from './lib/catalog.ts';
import { readAll, secretClient } from './lib/db.ts';
import { chunk } from './lib/ingest.ts';
import {
  assignProductIds,
  decisionsToMappings,
  keepAdminBrands,
  keepStoredBarcodes,
  listingChanges,
  listingKey,
  mappingsToDecisions,
  pairKey,
  productDataChanged,
  reviewDiff,
  reviewRows,
  scrapedListingsOnly,
  type DecisionRow,
  type ProductData,
  type ProductGroup,
  type ReviewRow,
  type StoredBrand,
} from './lib/products.ts';
import type { RawProduct } from './stores/types.ts';

const BATCH = 500;

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(2);
}

const { values: flags } = parseArgs({
  options: {
    'dry-run': { type: 'boolean', default: false },
    'import-confirmed': { type: 'boolean', default: false },
  },
});
const dryRun = flags['dry-run'];

let db: SupabaseClient;
try {
  db = secretClient();
} catch (e) {
  fail((e as Error).message);
}

interface ListingRow {
  id: number;
  store_id: string;
  external_id: string;
  name: string;
  unit_of_measurement: string | null;
  barcode: string | null;
  queries: string[];
  product_id: number | null;
  origin: string;
}
type StoredProduct = ProductData & StoredBrand & { id: number };

function check(label: string, error: { message: string } | null) {
  if (error) throw new Error(`${label}: ${error.message}`);
}

async function main() {
  console.log(`Matching Listings in Supabase${dryRun ? '  (dry run: nothing is written)' : ''}`);

  const listings = scrapedListingsOnly(
    await readAll<ListingRow>('listings', (from, to) =>
      db.from('listings').select('id, store_id, external_id, name, unit_of_measurement, barcode, queries, product_id, origin').order('id').range(from, to),
    ),
  );
  const prices = await readAll<{ listing_id: number; price: number }>('latest prices', (from, to) =>
    db.from('latest_prices').select('listing_id, price').order('listing_id').range(from, to),
  );
  const priceOf = new Map(prices.map((p) => [p.listing_id, Number(p.price)]));
  const idOf = new Map(listings.map((l) => [listingKey(l.store_id, l.external_id), l.id]));
  const keyOf = new Map(listings.map((l) => [l.id, listingKey(l.store_id, l.external_id)]));
  console.log(`  ${listings.length} listings read`);

  if (flags['import-confirmed']) {
    const { rows, missing } = mappingsToDecisions(await readMappings(MAPPINGS_FILE), idOf);
    for (const m of missing) console.warn(`  ! confirmed.json pair not in Supabase, skipped: ${m}`);
    if (!dryRun && rows.length) {
      const { error } = await db.from('match_decisions').upsert(rows, { onConflict: 'listing_a,listing_b', ignoreDuplicates: true });
      check('importing confirmed.json', error);
    }
    console.log(`  confirmed.json: ${rows.length} pairs ${dryRun ? 'would be imported' : 'imported (existing ones skipped)'}`);
  }

  const decisions = await readAll<DecisionRow>('match decisions', (from, to) =>
    db.from('match_decisions').select('listing_a, listing_b, decision').order('id').range(from, to),
  );
  const decided = new Set(decisions.map((d) => pairKey(d.listing_a, d.listing_b)));
  console.log(`  ${decisions.length} match decisions read`);

  const brands = brandsFromRows(
    await readAll<BrandRow>('brands', (from, to) => db.from('brands').select('name, aliases').order('id').range(from, to)).catch(
      (e: Error) => fail(`${e.message}. Has the migration *_add_brands_table.sql been applied?`),
    ),
  );
  if (brands.length === 0) fail('the brands table is empty; the matcher would remove every brand.');
  console.log(`  ${brands.length} brands read`);

  const storedProducts = await readAll<StoredProduct>('products', (from, to) =>
    db.from('products').select('id, name, brand, brand_source, category, variant_key, attrs, size_label, barcode').order('id').range(from, to),
  );
  const storedById = new Map(storedProducts.map((p) => [p.id, p]));
  const brandOverrides: Record<string, string | null> = {};
  for (const l of listings) {
    const product = l.product_id === null ? undefined : storedById.get(l.product_id);
    if (product && product.brand_source !== 'auto') brandOverrides[listingKey(l.store_id, l.external_id)] = product.brand;
  }
  console.log(`  ${Object.keys(brandOverrides).length} listings with a brand chosen by an Admin`);

  const raw: Record<string, RawProduct[]> = {};
  for (const l of listings) {
    const price = priceOf.get(l.id);
    if (price === undefined) continue;
    (raw[l.store_id] ??= []).push({
      store: l.store_id,
      id: l.external_id,
      name: l.name,
      price,
      unitOfMeasurement: l.unit_of_measurement ?? undefined,
      barcode: l.barcode,
      query: l.queries[0] ?? '',
      queries: l.queries,
      scrapedAt: '',
    });
  }
  const stores = Object.fromEntries(Object.keys(raw).map((id) => [id, { name: id, url: '' }]));
  const { catalog, reviewQueue, warnings } = buildCatalog({
    raw,
    stores,
    mappings: decisionsToMappings(decisions, keyOf),
    brands,
    brandOverrides,
    generatedAt: new Date().toISOString(),
  });
  if (warnings.length) console.warn(`  ! ${warnings.length} matcher warning(s), first: ${warnings[0]}`);

  const groupsFound: ProductGroup[] = catalog.products.map((p) => ({
    key: p.id,
    listingIds: p.listingIds.map((k) => idOf.get(k)!),
    data: {
      name: p.name,
      brand: p.brand,
      category: p.category,
      variant_key: p.variantKey,
      attrs: p.attrs,
      size_label: p.size?.label ?? null,
      barcode: p.barcode,
    },
  }));

  const currentProductOf = new Map(listings.map((l) => [l.id, l.product_id]));
  const assigned = assignProductIds(groupsFound, currentProductOf);
  const storedBarcodes = new Map(storedProducts.map((p) => [p.id, p.barcode]));
  const groups = keepStoredBarcodes(keepAdminBrands(groupsFound, assigned, storedById), assigned, storedBarcodes);

  const newGroups = groups.filter((g) => assigned.get(g.key) === null);
  const changedGroups = groups.filter((g) => {
    const id = assigned.get(g.key);
    return id != null && (!storedById.has(id) || productDataChanged(storedById.get(id)!, g.data));
  });

  const productIdOf = new Map<string, number>();
  for (const [key, id] of assigned) if (id !== null) productIdOf.set(key, id);
  if (dryRun) {
    let temp = -1;
    for (const g of newGroups) productIdOf.set(g.key, temp--);
  } else {
    for (const group of chunk(newGroups, BATCH)) {
      const { data, error } = await db.from('products').insert(group.map((g) => g.data)).select('id, name');
      check('creating products', error);
      if (!data || data.length !== group.length || data.some((row, i) => row.name !== group[i].data.name)) {
        throw new Error('creating products: the database answered in an unexpected order, nothing was linked');
      }
      group.forEach((g, i) => productIdOf.set(g.key, data[i].id));
    }
    for (const group of chunk(changedGroups, BATCH)) {
      const rows = group.map((g) => ({ id: assigned.get(g.key)!, ...g.data, updated_at: new Date().toISOString() }));
      const { error } = await db.from('products').upsert(rows, { onConflict: 'id' });
      check('updating products', error);
    }
  }

  const changes = listingChanges(groups, productIdOf, currentProductOf);
  if (!dryRun) {
    for (const group of chunk(changes, 1000)) {
      const { error } = await db.rpc('set_listing_products', { changes: group });
      check('linking listings', error);
    }
  }

  const nextReview = reviewRows(reviewQueue, idOf, decided);
  const storedReview = await readAll<ReviewRow & { id: number }>('review items', (from, to) =>
    db.from('match_review_items').select('id, listing_a, listing_b, score, reason').order('id').range(from, to),
  );
  const { add, removeIds } = reviewDiff(storedReview, nextReview);
  if (!dryRun) {
    for (const ids of chunk(removeIds, 200)) {
      const { error } = await db.from('match_review_items').delete().in('id', ids);
      check('removing old review items', error);
    }
    for (const group of chunk(add, BATCH)) {
      const { error } = await db.from('match_review_items').insert(group);
      check('adding review items', error);
    }
  }

  const storeOf = new Map(listings.map((l) => [l.id, l.store_id]));
  const multiStore = groups.filter((g) => new Set(g.listingIds.map((id) => storeOf.get(id))).size > 1).length;
  const unpriced = listings.length - Object.values(raw).reduce((n, list) => n + list.length, 0);
  console.log(`\nSummary${dryRun ? ' (dry run, nothing written)' : ''}:`);
  console.log(`  products: ${groups.length} in total, ${newGroups.length} new, ${changedGroups.length} updated, ${multiStore} sold by 2+ stores`);
  console.log(`  listings: ${changes.length} linked to a different product${unpriced ? `, ${unpriced} without a price (not matched)` : ''}`);
  console.log(`  review list: ${nextReview.length} pairs (${add.length} added, ${removeIds.length} removed)`);
}

try {
  await main();
} catch (e) {
  console.error(`Error: ${(e as Error).message}`);
  process.exitCode = 1;
}
