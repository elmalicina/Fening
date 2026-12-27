import type { RawProduct } from '../stores/types.ts';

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
  queries: string[];
  last_checked_at: string;
}

export interface PriceValues {
  price: number;
  regular_price: number | null;
  on_sale: boolean;
}

export interface PriceRow extends PriceValues {
  listing_id: number;
  sale_valid_to: string | null;
  source: 'scraper';
  observed_at: string;
}

export interface StoredListing {
  id: number;
  last_checked_at: string;
}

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

export function toPriceValues(p: RawProduct): PriceValues {
  return {
    price: p.price,
    regular_price: p.regularPrice ?? null,
    on_sale: p.onSale ?? false,
  };
}

const cents = (x: number | null) => (x === null ? null : Math.round(x * 100));

export function priceChanged(previous: PriceValues | undefined, next: PriceValues): boolean {
  if (!previous) return true;
  return (
    cents(previous.price) !== cents(next.price) ||
    cents(previous.regular_price) !== cents(next.regular_price) ||
    previous.on_sale !== next.on_sale
  );
}

export function notOlderThanStored(products: RawProduct[], stored: Map<string, StoredListing>): RawProduct[] {
  return products.filter((p) => {
    const known = stored.get(p.id);
    return !known || Date.parse(p.scrapedAt) >= Date.parse(known.last_checked_at);
  });
}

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
      sale_valid_to: p.saleValidTo ? p.saleValidTo.slice(0, 10) : null,
      source: 'scraper',
      observed_at: p.scrapedAt,
    });
  }
  return { rows, unchanged };
}

export function chunk<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));
  return groups;
}
