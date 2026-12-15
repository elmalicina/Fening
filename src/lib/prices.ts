// Reading Stores and current prices from Supabase for the comparison
// (ticket 09). Read only: everyone may read these tables (RLS allows it).
// The comparison itself happens in compare.ts, which never asks Supabase.
import type { ListingPrice, Store } from './compare'
import { supabase } from './supabase'

export async function loadStores(): Promise<Store[]> {
  const { data, error } = await supabase.from('stores').select('id, name').order('name')
  if (error) throw new Error(error.message)
  return data
}

// The current price of every Listing of these Products, in every Store.
// Two steps, because latest_prices is a view (a saved query) and cannot be
// joined to listings in one request:
//   1. the Listings of the Products (Store, stock, last checked);
//   2. the newest price of each of those Listings.
export async function loadPrices(productIds: number[]): Promise<ListingPrice[]> {
  if (productIds.length === 0) return []

  const listings = await supabase
    .from('listings')
    .select('id, store_id, product_id, in_stock, last_checked_at')
    .in('product_id', productIds)
  if (listings.error) throw new Error(listings.error.message)
  if (listings.data.length === 0) return []

  const prices = await supabase
    .from('latest_prices')
    .select('listing_id, price, regular_price, on_sale, sale_valid_to, source, observed_at')
    .in(
      'listing_id',
      listings.data.map((listing) => listing.id),
    )
  if (prices.error) throw new Error(prices.error.message)

  const priceOf = new Map(prices.data.map((price) => [price.listing_id, price]))
  const result: ListingPrice[] = []
  for (const listing of listings.data) {
    const price = priceOf.get(listing.id)
    if (!price) continue // a Listing without any price is simply missing

    result.push({
      listingId: listing.id,
      storeId: listing.store_id,
      productId: listing.product_id,
      price: Number(price.price), // numeric columns can arrive as text
      regularPrice: price.regular_price === null ? null : Number(price.regular_price),
      onSale: price.on_sale,
      saleValidTo: price.sale_valid_to,
      inStock: listing.in_stock,
      // A new price row is only saved when the price changes, so for scraped
      // prices the Listing's "last checked" date says how fresh the price is.
      // Prices from Admins or Users are as fresh as the day they were seen.
      checkedAt: localDate(
        new Date(price.source === 'scraper' ? listing.last_checked_at : price.observed_at),
      ),
    })
  }
  return result
}

// A date as 'YYYY-MM-DD' in the user's own time zone,
// e.g. 2026-12-15 at 00:30 in Sarajevo is '2026-12-15', not the UTC day before.
export function localDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0') // getMonth() counts from 0
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
