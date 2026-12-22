// The Scan page: the price of one Product in each Store, cheapest first.
// It uses the same rules as the Compare page (compare.ts): one price per Store,
// a sale that has ended no longer counts, and an old price is marked.
// Pure logic, no database, so it is tested in scanPrices.test.ts.
import { OUTDATED_AFTER_DAYS, bestOffer, daysBetween, type ListingPrice, type Store } from './compare.ts'

export type StorePrice = {
  storeId: string
  storeName: string
  price: number // KM
  onSale: boolean
  inStock: boolean | null // online stock; null = unknown
  outdated: boolean // checked more than OUTDATED_AFTER_DAYS days ago
}

// `today` is a 'YYYY-MM-DD' string. Stores with no price for the Product are left out.
export function pricesByStore(prices: ListingPrice[], stores: Store[], today: string): StorePrice[] {
  const rows: StorePrice[] = []
  for (const store of stores) {
    const productId = prices.find((listing) => listing.storeId === store.id)?.productId
    if (productId === undefined) continue
    const offer = bestOffer(prices, store.id, productId, today)
    if (!offer) continue
    rows.push({
      storeId: store.id,
      storeName: store.name,
      price: offer.unitPrice,
      onSale: offer.onSale,
      inStock: offer.listing.inStock,
      outdated: daysBetween(offer.listing.checkedAt, today) > OUTDATED_AFTER_DAYS,
    })
  }
  // in stock first, then the lowest price
  return rows.sort((a, b) => Number(a.inStock === false) - Number(b.inStock === false) || a.price - b.price)
}
