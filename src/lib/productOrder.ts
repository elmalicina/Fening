type SoldBy = { listings: { store_id: string }[] }

export function storeCount(product: SoldBy): number {
  return new Set(product.listings.map((listing) => listing.store_id)).size
}

export function sortProductsByStores<P extends SoldBy>(products: P[]): P[] {
  return [...products].sort((a, b) => storeCount(b) - storeCount(a))
}

export function multiStoreCount(products: SoldBy[]): number {
  return products.filter((product) => storeCount(product) > 1).length
}
