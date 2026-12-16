// Price submissions (ticket 14): a logged-in User reports a price they saw
// in a Store; an Admin approves or rejects it. Nothing a User sends is public
// until an Admin approves it.
//
// The database checks every rule again (RLS in
// supabase/migrations/20261216182959_create_price_submissions.sql), so the
// checks on the screen are only there to explain problems early.
import { supabase } from './supabase'

export type SubmissionStatus = 'pending' | 'approved' | 'rejected'

// One submission, as "My submissions" shows it.
export type Submission = {
  id: number
  productId: number
  productName: string
  storeName: string
  price: number
  seenOn: string // 'YYYY-MM-DD'
  status: SubmissionStatus
  createdAt: string
}

// The Stores that already have a scraped (online) price for this Product.
// A scraped price wins, so these Stores cannot be chosen in the form.
export async function storesWithScrapedPrice(productId: number): Promise<Set<string>> {
  const listings = await supabase.from('listings').select('id, store_id').eq('product_id', productId)
  if (listings.error) throw new Error(listings.error.message)
  if (listings.data.length === 0) return new Set()

  const scraped = await supabase
    .from('prices')
    .select('listing_id')
    .eq('source', 'scraper')
    .in(
      'listing_id',
      listings.data.map((listing) => listing.id),
    )
  if (scraped.error) throw new Error(scraped.error.message)

  const scrapedListings = new Set(scraped.data.map((price) => price.listing_id))
  return new Set(listings.data.filter((l) => scrapedListings.has(l.id)).map((l) => l.store_id))
}

// Sends one submission. The database fills in who sent it (from the login)
// and the status (pending).
export async function submitPrice(submission: {
  productId: number
  storeId: string
  price: number
  seenOn: string
}): Promise<void> {
  const { error } = await supabase.from('price_submissions').insert({
    product_id: submission.productId,
    store_id: submission.storeId,
    price: submission.price,
    seen_on: submission.seenOn,
  })
  if (error) throw new Error(error.message)
}

// The logged-in User's own submissions, newest first. RLS returns only
// their own rows (an Admin would get everyone's, so we also filter by user).
export async function loadMySubmissions(userId: string): Promise<Submission[]> {
  const { data, error } = await supabase
    .from('price_submissions')
    // products(name) and stores(name): the names come along in the same request
    .select('id, product_id, price, seen_on, status, created_at, products(name), stores(name)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)

  // Each submission has exactly one Product and one Store, so Supabase returns
  // them as one object each. Without generated database types the library
  // guesses a list, so we describe the real shape here.
  const rows = data as unknown as {
    id: number
    product_id: number
    price: number | string
    seen_on: string
    status: SubmissionStatus
    created_at: string
    products: { name: string } | null
    stores: { name: string } | null
  }[]

  return rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    productName: row.products?.name ?? 'Unknown product',
    storeName: row.stores?.name ?? 'Unknown store',
    price: Number(row.price), // numeric columns can arrive as text
    seenOn: row.seen_on,
    status: row.status,
    createdAt: row.created_at,
  }))
}
