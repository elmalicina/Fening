// Match review (ticket 13): the matcher (`npm run match`) puts pairs of
// Listings it is not sure about in match_review_items. An Admin looks at each
// pair and says whether both Listings are the same product.
//
// Only Admins can read the pairs or decide them. The database checks that
// again (RLS and resolve_match_review() in
// supabase/migrations/20261218120000_admin_match_review.sql).
import { supabase } from './supabase'

// One side of a pair: a product as one Store sells it.
export type ReviewListing = {
  id: number
  name: string // the Store's original name, never changed
  storeName: string
  url: string | null // the product page in the Store's web shop
  imageUrl: string | null
  productId: number | null // null = not linked to a Product yet
  details: string // brand · size from its Product, e.g. "Meggle · 1 l"
}

// One uncertain pair waiting for an Admin.
export type ReviewPair = {
  id: number
  score: number // how alike the names are, 0 to 1
  reason: string // why the matcher was not sure, e.g. "brand unknown – please confirm"
  a: ReviewListing
  b: ReviewListing
}

// The same columns for both Listings of a pair. The Store's name and the
// Product's brand and size come along in the same request.
const LISTING_COLUMNS =
  'id, name, url, image_url, product_id, stores(name), products(brand, size_label)'

// match_review_items points to listings twice (listing_a and listing_b), so
// each one is named: "a:listings!listing_a" = the Listing in column listing_a.
const PAIR_COLUMNS = `id, score, reason, a:listings!listing_a(${LISTING_COLUMNS}), b:listings!listing_b(${LISTING_COLUMNS})`

// Each pair has exactly one Listing per side, each with one Store and at most
// one Product. Without generated database types the library guesses lists,
// so we describe the real shape here (as in submissions.ts).
type ListingRow = {
  id: number
  name: string
  url: string | null
  image_url: string | null
  product_id: number | null
  stores: { name: string } | null
  products: { brand: string | null; size_label: string | null } | null
}

type PairRow = {
  id: number
  score: number | string // numeric columns can arrive as text
  reason: string
  a: ListingRow | null
  b: ListingRow | null
}

function toReviewListing(row: ListingRow): ReviewListing {
  return {
    id: row.id,
    name: row.name,
    storeName: row.stores?.name ?? 'Unknown store',
    url: row.url,
    imageUrl: row.image_url,
    productId: row.product_id,
    details: [row.products?.brand, row.products?.size_label].filter(Boolean).join(' · '),
  }
}

// Every pair still waiting, the most likely matches first.
//
// Pairs whose two Listings are already in the same Product are left out:
// that happens when an Admin confirmed another pair that merged their
// Products. There is nothing left to decide, and the next `npm run match`
// removes them from the list.
export async function loadReviewPairs(): Promise<ReviewPair[]> {
  const { data, error } = await supabase
    .from('match_review_items')
    .select(PAIR_COLUMNS)
    .order('score', { ascending: false })
    .order('id')
  if (error) throw new Error(error.message)

  return (data as unknown as PairRow[])
    .filter((row) => row.a && row.b) // always true: a pair points to two existing Listings
    .map((row) => ({
      id: row.id,
      score: Number(row.score),
      reason: row.reason,
      a: toReviewListing(row.a!),
      b: toReviewListing(row.b!),
    }))
    .filter((pair) => pair.a.productId === null || pair.a.productId !== pair.b.productId)
}

// Confirm (same = true): both Listings end up in one Product straight away.
// Reject (same = false): they stay apart. Either way the decision is saved
// with who decided and when, and the pair leaves the list. Everything happens
// in one database function, so it is all saved or nothing is.
// Throws the database's message, e.g. "This pair was already decided…".
export async function resolveMatch(pairId: number, same: boolean): Promise<void> {
  const { error } = await supabase.rpc('resolve_match_review', { item_id: pairId, same })
  if (error) throw new Error(error.message)
}
