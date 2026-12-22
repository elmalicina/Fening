// Matching into Supabase (ticket 05): pure logic, no database, so it is easy to test.
// The database reads and writes are in ../match.ts.
//
// The matcher itself is unchanged (lib/matching.ts, called through buildCatalog).
// This file adds what a database needs on top of it:
//   - product ids that stay the same between runs (shopping lists will point to them)
//   - admin decisions from Supabase used as the matcher's input
//   - a review list without pairs that already have a decision

import type { ConfirmedMappings, ReviewItem } from './matching.ts';

/** "store:shopProductId", the id the matcher uses for a Listing, e.g. "amko:115779". */
export const listingKey = (store: string, externalId: string) => `${store}:${externalId}`;

/**
 * Only the Listings the scraper found. Listings created by an approved price
 * submission (ticket 14) or by an Admin (ticket 16) have another origin; the
 * matcher must leave them alone, or a run could move them to another Product.
 */
export function scrapedListingsOnly<T extends { origin: string }>(listings: T[]): T[] {
  return listings.filter((listing) => listing.origin === 'scraper');
}

/** A pair of Listing ids in database order (smaller id first), as "a|b". */
export const pairKey = (x: number, y: number) => (x < y ? `${x}|${y}` : `${y}|${x}`);

/** One match decision as stored in Supabase. */
export interface DecisionRow {
  listing_a: number;
  listing_b: number;
  decision: 'same' | 'not_same';
}

/** The product fields the match command writes. */
export interface ProductData {
  name: string;
  brand: string | null;
  category: string;
  variant_key: string;
  attrs: Record<string, string>;
  size_label: string | null;
  barcode: string | null;
}

/** One group of Listings the matcher says are the same product. */
export interface ProductGroup {
  /** The matcher's own product id ("p:amko:115779" or "gtin:..."); only used inside one run. */
  key: string;
  listingIds: number[];
  data: ProductData;
}

/** Turn Supabase decisions into the matcher's input format (confirmed.json format). */
export function decisionsToMappings(decisions: DecisionRow[], keyOf: Map<number, string>): ConfirmedMappings {
  const mappings: ConfirmedMappings = { sameAs: [], notSame: [] };
  for (const d of decisions) {
    const a = keyOf.get(d.listing_a), b = keyOf.get(d.listing_b);
    if (!a || !b) continue; // should not happen: decisions point to existing Listings
    if (d.decision === 'same') mappings.sameAs.push({ listing: a, sameAs: b });
    else mappings.notSame.push({ a, b });
  }
  return mappings;
}

/**
 * Decide which product id each group gets, so ids stay stable between runs.
 * - A group keeps the product its Listings already have; if they disagree, the
 *   product most of them have wins.
 * - A product id goes to one group only (when a group was split, the bigger part keeps it).
 * - Groups with no usable old id get null, which means "create a new product".
 * `currentProductOf`: Listing id -> its product id today (null or missing = none).
 */
export function assignProductIds(groups: ProductGroup[], currentProductOf: Map<number, number | null>): Map<string, number | null> {
  // Count, per group, how many of its Listings already point to each product.
  const candidates: { group: string; product: number; votes: number }[] = [];
  for (const g of groups) {
    const votes = new Map<number, number>();
    for (const id of g.listingIds) {
      const product = currentProductOf.get(id);
      if (product != null) votes.set(product, (votes.get(product) ?? 0) + 1);
    }
    for (const [product, n] of votes) candidates.push({ group: g.key, product, votes: n });
  }

  // Most votes first; ties broken by the older (smaller) product id, then group key,
  // so the result is always the same for the same input.
  candidates.sort((p, q) => q.votes - p.votes || p.product - q.product || p.group.localeCompare(q.group));

  const assigned = new Map<string, number | null>();
  const taken = new Set<number>();
  for (const c of candidates) {
    if (assigned.has(c.group) || taken.has(c.product)) continue;
    assigned.set(c.group, c.product);
    taken.add(c.product);
  }
  for (const g of groups) if (!assigned.has(g.key)) assigned.set(g.key, null);
  return assigned;
}

/** Listings whose product id must change: [{ listing_id, product_id }]. */
export function listingChanges(
  groups: ProductGroup[],
  productIdOf: Map<string, number>,
  currentProductOf: Map<number, number | null>,
): { listing_id: number; product_id: number }[] {
  const changes: { listing_id: number; product_id: number }[] = [];
  for (const g of groups) {
    const product = productIdOf.get(g.key);
    if (product === undefined) throw new Error(`No product id for group ${g.key}`);
    for (const id of g.listingIds) if ((currentProductOf.get(id) ?? null) !== product) changes.push({ listing_id: id, product_id: product });
  }
  return changes;
}

/** What the matcher needs to know about a stored product's brand (ticket 20). */
export interface StoredBrand {
  brand: string | null;
  /** 'auto' = found by the matcher, 'admin' = chosen by an Admin, 'none' = "no brand, on purpose". */
  brand_source: string;
}

/**
 * A brand an Admin chose (or "no brand, on purpose") is never replaced by what the
 * matcher finds in the name: the group takes the stored brand. Returns new groups.
 */
export function keepAdminBrands(
  groups: ProductGroup[],
  assigned: Map<string, number | null>,
  stored: Map<number, StoredBrand>,
): ProductGroup[] {
  return groups.map((g) => {
    const id = assigned.get(g.key);
    const kept = id == null ? undefined : stored.get(id);
    return kept && kept.brand_source !== 'auto' ? { ...g, data: { ...g.data, brand: kept.brand } } : g;
  });
}

/**
 * A barcode an Admin typed for a product (barcode scan page) is never erased by the
 * matcher. The matcher only knows barcodes that stores give, and no store gives one
 * today, so it would set the barcode back to empty. If the matcher did find a barcode
 * in the Listings, that one wins. Returns new groups.
 */
export function keepStoredBarcodes(
  groups: ProductGroup[],
  assigned: Map<string, number | null>,
  stored: Map<number, string | null>,
): ProductGroup[] {
  return groups.map((g) => {
    const id = assigned.get(g.key);
    const kept = id == null ? null : stored.get(id) ?? null;
    return g.data.barcode === null && kept !== null ? { ...g, data: { ...g.data, barcode: kept } } : g;
  });
}

/** True when a stored product's fields differ from what the matcher computed now. */
export function productDataChanged(stored: ProductData, next: ProductData): boolean {
  return (
    stored.name !== next.name ||
    stored.brand !== next.brand ||
    stored.category !== next.category ||
    stored.variant_key !== next.variant_key ||
    stored.size_label !== next.size_label ||
    stored.barcode !== next.barcode ||
    JSON.stringify(sortKeys(stored.attrs)) !== JSON.stringify(sortKeys(next.attrs))
  );
}

// The database may return JSON keys in another order, so compare them sorted.
function sortKeys(o: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
}

/** One row of match_review_items, as the match command writes it. */
export interface ReviewRow {
  listing_a: number;
  listing_b: number;
  score: number;
  reason: string;
}

/**
 * Turn the matcher's review pairs into database rows.
 * Pairs that already have a decision are left out, so an Admin is never asked twice.
 */
export function reviewRows(review: ReviewItem[], idOf: Map<string, number>, decided: Set<string>): ReviewRow[] {
  const rows = new Map<string, ReviewRow>();
  for (const r of review) {
    const x = idOf.get(r.a), y = idOf.get(r.b);
    if (x === undefined || y === undefined) continue;
    const key = pairKey(x, y);
    if (decided.has(key) || rows.has(key)) continue;
    rows.set(key, { listing_a: Math.min(x, y), listing_b: Math.max(x, y), score: r.score, reason: r.reason });
  }
  return [...rows.values()];
}

/**
 * Compare the review list in the database with the new one.
 * Returns the rows to add and the ids of stored rows that are no longer needed.
 */
export function reviewDiff(
  stored: (ReviewRow & { id: number })[],
  next: ReviewRow[],
): { add: ReviewRow[]; removeIds: number[] } {
  const nextKeys = new Set(next.map((r) => pairKey(r.listing_a, r.listing_b)));
  const storedKeys = new Set(stored.map((r) => pairKey(r.listing_a, r.listing_b)));
  return {
    add: next.filter((r) => !storedKeys.has(pairKey(r.listing_a, r.listing_b))),
    removeIds: stored.filter((r) => !nextKeys.has(pairKey(r.listing_a, r.listing_b))).map((r) => r.id),
  };
}

/** One match_decisions row to import from confirmed.json. */
export interface DecisionImport {
  listing_a: number;
  listing_b: number;
  decision: 'same' | 'not_same';
  note: string | null;
}

/**
 * Turn confirmed.json into match_decisions rows (one-time import).
 * Pairs whose Listings are not in Supabase are reported in `missing`.
 */
export function mappingsToDecisions(
  mappings: { sameAs: { listing: string; sameAs: string; note?: string }[]; notSame: { a: string; b: string; note?: string }[] },
  idOf: Map<string, number>,
): { rows: DecisionImport[]; missing: string[] } {
  const rows = new Map<string, DecisionImport>();
  const missing: string[] = [];
  const add = (a: string, b: string, decision: 'same' | 'not_same', note?: string) => {
    const x = idOf.get(a), y = idOf.get(b);
    if (x === undefined || y === undefined) {
      missing.push(`${a} / ${b}`);
      return;
    }
    rows.set(pairKey(x, y), { listing_a: Math.min(x, y), listing_b: Math.max(x, y), decision, note: note ?? null });
  };
  for (const m of mappings.sameAs) add(m.listing, m.sameAs, 'same', m.note);
  for (const m of mappings.notSame) add(m.a, m.b, 'not_same', m.note);
  return { rows: [...rows.values()], missing };
}
