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

// ---- Admin review ----------------------------------------------------------

// One submission as the Admin area shows it (queue and history).
export type AdminSubmission = {
  id: number
  productId: number
  productName: string
  productDetails: string // brand · size, e.g. "Meggle · 1 l"
  storeId: string
  storeName: string
  price: number
  seenOn: string // 'YYYY-MM-DD'
  createdAt: string
  status: SubmissionStatus
  reviewedAt: string | null // null while pending
  userId: string // who sent it (shown only as "you" or not)
  reviewedBy: string | null // which Admin decided
}

// The queue uses the same shape.
export type PendingSubmission = AdminSubmission

const ADMIN_COLUMNS =
  'id, product_id, store_id, price, seen_on, created_at, status, reviewed_at, user_id, reviewed_by, products(name, brand, size_label), stores(name)'

// One Product and one Store per submission (see loadMySubmissions), so we
// describe the real shape the library cannot guess.
type AdminRow = {
  id: number
  product_id: number
  store_id: string
  price: number | string
  seen_on: string
  created_at: string
  status: SubmissionStatus
  reviewed_at: string | null
  user_id: string
  reviewed_by: string | null
  products: { name: string; brand: string | null; size_label: string | null } | null
  stores: { name: string } | null
}

function toAdminSubmission(row: AdminRow): AdminSubmission {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.products?.name ?? 'Unknown product',
    productDetails: [row.products?.brand, row.products?.size_label].filter(Boolean).join(' · '),
    storeId: row.store_id,
    storeName: row.stores?.name ?? row.store_id,
    price: Number(row.price), // numeric columns can arrive as text
    seenOn: row.seen_on,
    createdAt: row.created_at,
    status: row.status,
    reviewedAt: row.reviewed_at,
    userId: row.user_id,
    reviewedBy: row.reviewed_by,
  }
}

// Every pending submission, oldest first (the one waiting longest on top).
// Only Admins get everyone's rows: for anyone else RLS returns only their own.
export async function loadPendingSubmissions(): Promise<PendingSubmission[]> {
  const { data, error } = await supabase
    .from('price_submissions')
    .select(ADMIN_COLUMNS)
    .eq('status', 'pending')
    .order('created_at')
  if (error) throw new Error(error.message)
  return (data as unknown as AdminRow[]).map(toAdminSubmission)
}

// The history: every submission of every User, newest first, whatever its
// status. Decisions are never deleted, so this is the full record.
export async function loadAllSubmissions(): Promise<AdminSubmission[]> {
  const { data, error } = await supabase
    .from('price_submissions')
    .select(ADMIN_COLUMNS)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data as unknown as AdminRow[]).map(toAdminSubmission)
}

// Approve (adds the Price, and the Listing if the Store had none) or reject
// (changes nothing public). Everything happens in one database function,
// review_submission(), so it is all saved or nothing is.
// Throws the database's message, e.g. "This store now has an online price…".
export async function reviewSubmission(id: number, approve: boolean): Promise<void> {
  const { error } = await supabase.rpc('review_submission', { submission_id: id, approve })
  if (error) throw new Error(error.message)
}
