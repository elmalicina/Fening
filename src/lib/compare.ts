// Price comparison (ticket 09): prices a shopping list at every Store.
//
// This is a "pure" module: it gets everything it needs as input (list items,
// prices, Stores, today's date) and only returns a result. It never asks
// Supabase and never touches the screen, so it can be tested with node:test.
// Reading the prices from Supabase happens elsewhere (src/lib/prices.ts).
//
// Rules:
// - A missing price is never counted as 0: the item is listed as missing.
// - Only the exact Product is used, never a similar one.
// - An active sale price is used; after the sale's end date, the regular price.
// - A price older than OUTDATED_AFTER_DAYS is marked "may be outdated".
// - Out-of-stock (online) Listings still count, they are only labelled:
//   the online shop's stock is not the shelf in the shop.
//
// Dates are plain 'YYYY-MM-DD' strings, so there are no time zone surprises.
// Money is added up in cents (whole numbers), because adding decimal numbers
// directly gives results like 0.1 + 0.2 = 0.30000000000000004.

// The "may be outdated" limit in days: the only place to change it.
export const OUTDATED_AFTER_DAYS = 7

export type Store = {
  id: string // e.g. "tropic"
  name: string // e.g. "Tropic"
}

// One item of the list to compare.
export type CompareItem = {
  productId: number
  name: string // only to show which items are missing
  quantity: number
}

// The current price of one Listing (a Product as one Store sells it).
export type ListingPrice = {
  listingId: number
  storeId: string
  productId: number
  price: number // what you pay now, in KM (the sale price during a sale)
  regularPrice: number | null // the price without a sale
  onSale: boolean
  saleValidTo: string | null // last day of the sale, if the Store shows it
  inStock: boolean | null // online stock; null = unknown
  checkedAt: string // the day this price was last confirmed
}

// One item in a Store's breakdown.
export type BreakdownLine = {
  productId: number
  name: string
  quantity: number
  unitPrice: number // KM
  subtotal: number // unitPrice × quantity, KM
  onSale: boolean // true when a sale price was used
  inStock: boolean | null
  checkedAt: string
  ageDays: number // how many days ago the price was checked
  outdated: boolean // older than the limit: "may be outdated"
}

// The result for one Store.
export type StoreBreakdown = {
  store: Store
  lines: BreakdownLine[] // the items this Store has a price for
  missing: CompareItem[] // the items without a price: never counted as 0
  total: number // sum of the subtotals of `lines`, KM
  complete: boolean // true when nothing is missing
  cheapest: boolean // the cheapest complete Store (ties: all of them)
  verifiedAt: string | null // oldest checkedAt in `lines`; null if no lines
}

export type CompareInput = {
  items: CompareItem[]
  prices: ListingPrice[]
  stores: Store[]
  today: string // 'YYYY-MM-DD'
  outdatedAfterDays?: number // default: OUTDATED_AFTER_DAYS
}

// Prices the list at every Store and returns the Stores in ranking order:
// 1. complete Stores, cheapest first (the cheapest is marked);
// 2. incomplete Stores: fewest missing items first, then cheapest first.
//    (Ranking these by total alone would put a Store with no prices at all
//    first, with a total of 0.)
// An empty list gives an empty result: there is nothing to compare.
export function compareStores({
  items,
  prices,
  stores,
  today,
  outdatedAfterDays = OUTDATED_AFTER_DAYS,
}: CompareInput): StoreBreakdown[] {
  if (items.length === 0) return []

  const breakdowns = stores.map((store) => {
    const lines: BreakdownLine[] = []
    const missing: CompareItem[] = []

    for (const item of items) {
      const offer = bestOffer(prices, store.id, item.productId, today)
      if (!offer) {
        missing.push(item)
        continue
      }
      const ageDays = daysBetween(offer.listing.checkedAt, today)
      lines.push({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        unitPrice: offer.unitPrice,
        subtotal: fromCents(toCents(offer.unitPrice) * item.quantity),
        onSale: offer.onSale,
        inStock: offer.listing.inStock,
        checkedAt: offer.listing.checkedAt,
        ageDays,
        outdated: ageDays > outdatedAfterDays,
      })
    }

    const totalCents = lines.reduce((sum, line) => sum + toCents(line.subtotal), 0)
    return {
      store,
      lines,
      missing,
      total: fromCents(totalCents),
      complete: missing.length === 0,
      cheapest: false, // set below, once all Stores are known
      // 'YYYY-MM-DD' strings sort like dates, so the smallest is the oldest
      verifiedAt: lines.length > 0 ? lines.map((line) => line.checkedAt).sort()[0] : null,
    }
  })

  breakdowns.sort(
    (a, b) =>
      Number(b.complete) - Number(a.complete) || // complete Stores first
      a.missing.length - b.missing.length || // then fewer missing items
      a.total - b.total || // then the lower total
      a.store.name.localeCompare(b.store.name), // same total: A-Z, so the order never jumps
  )

  const completeTotals = breakdowns.filter((b) => b.complete).map((b) => b.total)
  const lowest = Math.min(...completeTotals) // Infinity when no Store is complete
  for (const breakdown of breakdowns) {
    breakdown.cheapest = breakdown.complete && breakdown.total === lowest
  }

  return breakdowns
}

// The price a shopper would pay for one Listing today.
// During a sale `price` is already the sale price. When the sale's last day
// has passed (and no newer price was saved yet), the regular price applies.
export function priceToday(
  listing: ListingPrice,
  today: string,
): { unitPrice: number; onSale: boolean } {
  const saleEnded = listing.onSale && listing.saleValidTo !== null && listing.saleValidTo < today
  if (saleEnded && listing.regularPrice !== null) {
    return { unitPrice: listing.regularPrice, onSale: false }
  }
  return { unitPrice: listing.price, onSale: listing.onSale && !saleEnded }
}

// A Store can sell the same Product as two Listings (for example two shop
// pages). Use the cheapest one that is in stock; if none is in stock, the
// cheapest one. Returns undefined when the Store has no price for it.
function bestOffer(prices: ListingPrice[], storeId: string, productId: number, today: string) {
  const offers = prices
    .filter((listing) => listing.storeId === storeId && listing.productId === productId)
    .map((listing) => ({ listing, ...priceToday(listing, today) }))

  offers.sort(
    (a, b) =>
      Number(a.listing.inStock === false) - Number(b.listing.inStock === false) ||
      a.unitPrice - b.unitPrice,
  )
  return offers[0]
}

// Whole days from one 'YYYY-MM-DD' date to another (later) one.
export function daysBetween(from: string, to: string): number {
  const DAY = 24 * 60 * 60 * 1000
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY)
}

function toCents(km: number): number {
  return Math.round(km * 100)
}

function fromCents(cents: number): number {
  return cents / 100
}
