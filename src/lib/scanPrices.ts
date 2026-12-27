import { OUTDATED_AFTER_DAYS, bestOffer, daysBetween, type ListingPrice, type Store } from './compare.ts'

export type StorePrice = {
  storeId: string
  storeName: string
  price: number
  onSale: boolean
  inStock: boolean | null
  outdated: boolean
}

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
  return rows.sort((a, b) => Number(a.inStock === false) - Number(b.inStock === false) || a.price - b.price)
}
