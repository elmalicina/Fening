// Ordering search results by availability: Products that more than one Store
// sells come first, because only those can be compared. Plain functions without
// Supabase, so they can be tested with npm test.

type SoldBy = { listings: { store_id: string }[] }

// How many different Stores sell this Product (a Store can have two Listings).
export function storeCount(product: SoldBy): number {
  return new Set(product.listings.map((listing) => listing.store_id)).size
}

// A copy of the list with the Products of more Stores first. Equal ones keep
// their order (the sort of the browser is stable).
export function sortProductsByStores<P extends SoldBy>(products: P[]): P[] {
  return [...products].sort((a, b) => storeCount(b) - storeCount(a))
}

// How many of these Products are sold in two or more Stores.
export function multiStoreCount(products: SoldBy[]): number {
  return products.filter((product) => storeCount(product) > 1).length
}
