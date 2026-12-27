import { supabase } from './supabase'

export type ReviewListing = {
  id: number
  name: string
  storeName: string
  url: string | null
  imageUrl: string | null
  productId: number | null
  details: string
}

export type ReviewPair = {
  id: number
  score: number
  reason: string
  a: ReviewListing
  b: ReviewListing
}

const LISTING_COLUMNS =
  'id, name, url, image_url, product_id, stores(name), products(brand, size_label)'

const PAIR_COLUMNS = `id, score, reason, a:listings!listing_a(${LISTING_COLUMNS}), b:listings!listing_b(${LISTING_COLUMNS})`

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
  score: number | string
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

export async function loadReviewPairs(): Promise<ReviewPair[]> {
  const { data, error } = await supabase
    .from('match_review_items')
    .select(PAIR_COLUMNS)
    .order('score', { ascending: false })
    .order('id')
  if (error) throw new Error(error.message)

  return (data as unknown as PairRow[])
    .filter((row) => row.a && row.b)
    .map((row) => ({
      id: row.id,
      score: Number(row.score),
      reason: row.reason,
      a: toReviewListing(row.a!),
      b: toReviewListing(row.b!),
    }))
    .filter((pair) => pair.a.productId === null || pair.a.productId !== pair.b.productId)
}

export async function resolveMatch(pairId: number, same: boolean): Promise<void> {
  const { error } = await supabase.rpc('resolve_match_review', { item_id: pairId, same })
  if (error) throw new Error(error.message)
}
