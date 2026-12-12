// Ingest logic: turn scraped products into database rows, and decide which
// Price rows are needed. Pure functions only (no database, no files), so
// they are easy to test. The Supabase reads and writes are in ../ingest.ts.
//
// Rules (ticket 04):
// - Every scraped product becomes a Listing, matched or not.
// - A new Price row only when price, regular price or sale status changed.
//   Otherwise only the Listing's "last checked" date moves.
// - Data older than what is already stored is skipped, so an old file can
//   never overwrite newer data. Running the same files twice is safe: the
//   prices are unchanged, so no Price row is added.

import type { RawProduct } from '../stores/types.ts';

/** One row of the `listings` table, as the ingest writes it. */
export interface ListingRow {
  store_id: string;
  external_id: string;
  name: string;
  url: string | null;
  image_url: string | null;
  sku: string | null;
  barcode: string | null;
  store_category: string | null;
  unit_of_measurement: string | null;
  in_stock: boolean | null;
  /** Basket categories the product was found under (the matcher needs them). */
  queries: string[];
  last_checked_at: string;
}

/** The three values that decide whether a price "changed". */
export interface PriceValues {
  price: number;
  regular_price: number | null;
  on_sale: boolean;
}

/** One row of the `prices` table, as the ingest writes it. */
export interface PriceRow extends PriceValues {
  listing_id: number;
  sale_valid_to: string | null;
  source: 'scraper';
  observed_at: string;
}

/** What the database already knows about a Listing. */
export interface StoredListing {
  id: number;
  last_checked_at: string;
}

/** Turn one scraped product into a Listing row. Missing values become null. */
export function toListingRow(p: RawProduct): ListingRow {
  return {
    store_id: p.store,
    external_id: p.id,
    name: p.name,
    url: p.url ?? null,
    image_url: p.imageUrl ?? p.imageUrls?.[0] ?? null,
    sku: p.sku ?? null,
    barcode: p.barcode ?? null,
    store_category: p.storeCategory ?? null,
    unit_of_measurement: p.unitOfMeasurement ?? null,
    in_stock: p.inStock ?? null,
    queries: p.queries?.length ? p.queries : [p.query],
    last_checked_at: p.scrapedAt,
  };
}

/** The price values of one scraped product. */
export function toPriceValues(p: RawProduct): PriceValues {
  return {
    price: p.price,
    regular_price: p.regularPrice ?? null,
    on_sale: p.onSale ?? false,
  };
}

// Compare money in whole cents: 1.1 + 0.2 is 1.3000000000000003 in JavaScript,
// and the database returns numbers like 3.10 as 3.1.
const cents = (x: number | null) => (x === null ? null : Math.round(x * 100));

/** True when a new Price row is needed (no price yet, or a value changed). */
export function priceChanged(previous: PriceValues | undefined, next: PriceValues): boolean {
  if (!previous) return true;
  return (
    cents(previous.price) !== cents(next.price) ||
    cents(previous.regular_price) !== cents(next.regular_price) ||
    previous.on_sale !== next.on_sale
  );
}

/**
 * Drop products that are older than what the database already has.
 * Same age is kept on purpose: if an earlier run stopped half-way, running the
 * same files again fills the gap (unchanged prices still add nothing).
 * `stored` maps the shop's product id (external_id) to the stored Listing.
 */
export function notOlderThanStored(products: RawProduct[], stored: Map<string, StoredListing>): RawProduct[] {
  return products.filter((p) => {
    const known = stored.get(p.id);
    return !known || Date.parse(p.scrapedAt) >= Date.parse(known.last_checked_at);
  });
}

/**
 * Decide which Price rows to add.
 * - `listingIds`: shop product id -> Listing id (after the Listings were saved)
 * - `latest`: Listing id -> its newest stored price
 * Returns the new rows and how many prices were unchanged.
 */
export function planPriceRows(
  products: RawProduct[],
  listingIds: Map<string, number>,
  latest: Map<number, PriceValues>,
): { rows: PriceRow[]; unchanged: number } {
  const rows: PriceRow[] = [];
  let unchanged = 0;
  for (const p of products) {
    const listingId = listingIds.get(p.id);
    if (listingId === undefined) throw new Error(`No Listing id for ${p.store}:${p.id}`);
    const values = toPriceValues(p);
    if (!priceChanged(latest.get(listingId), values)) {
      unchanged++;
      continue;
    }
    rows.push({
      listing_id: listingId,
      ...values,
      // Amko gives "2026-12-31T23:59:59" (local time); the column is a date.
      sale_valid_to: p.saleValidTo ? p.saleValidTo.slice(0, 10) : null,
      source: 'scraper',
      observed_at: p.scrapedAt,
    });
  }
  return { rows, unchanged };
}

/** Split a list into groups of `size` (the database gets rows in batches). */
export function chunk<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));
  return groups;
}
