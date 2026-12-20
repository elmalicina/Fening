// Price submissions (ticket 14): a logged-in User reports a price they saw
// in a Store; an Admin approves or rejects it. Nothing a User sends is public
// until an Admin approves it.
//
// The database checks every rule again (RLS in
// supabase/migrations/20261216182959_create_price_submissions.sql), so the
// checks on the screen are only there to explain problems early.
import type { CandidateProduct } from './likelyProducts'
import type { ReceiptAlias } from './receiptSuggestions'
import type { ReceiptItem } from './receiptForm'
import type { ReceiptInfo } from './review'
import { supabase } from './supabase'

export type SubmissionStatus = 'pending' | 'approved' | 'rejected'

// One submission, as "My submissions" shows it.
export type Submission = {
  id: number
  productId: number | null // null: a new Product that is not approved yet (ticket 15)
  isNewProduct: boolean // the User submitted it as a new Product (ticket 15)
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

// Sends one submission for a Product that is not in Fening yet (ticket 15).
// It waits for an Admin, who creates the Product or links it to an existing
// one. The database fills in who sent it and the status (pending).
export async function submitNewProduct(submission: {
  storeId: string
  category: string
  brand: string
  name: string
  size: number
  unit: string
  barcode: string | null // already checked and without spaces, or null
  price: number
  seenOn: string
}): Promise<void> {
  const { error } = await supabase.from('price_submissions').insert({
    store_id: submission.storeId,
    new_category: submission.category,
    new_brand: submission.brand.trim(),
    new_name: submission.name.trim(),
    new_size: submission.size,
    new_unit: submission.unit,
    new_barcode: submission.barcode,
    price: submission.price,
    seen_on: submission.seenOn,
  })
  if (error) throw new Error(error.message)
}

// Sends a receipt with all its lines (ticket 17). First the photo is uploaded
// to the private bucket, then one database function saves the receipt and
// every line together: either all of it is saved or nothing is.
export async function submitReceipt(receipt: {
  userId: string
  photo: Blob // already shrunk (receiptPhoto.ts)
  storeId: string
  date: string
  items: ReceiptItem[]
}): Promise<void> {
  const bucket = supabase.storage.from('receipts')
  // Users may upload only to a folder named after their own id.
  // The random part makes the file name unique and impossible to guess.
  const random = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const path = `${receipt.userId}/${random}.jpg`

  // cacheControl 0: browsers keep no copy of the photo, so deleted is deleted
  const upload = await bucket.upload(path, receipt.photo, { contentType: 'image/jpeg', cacheControl: '0' })
  if (upload.error) throw new Error(upload.error.message)

  const { error } = await supabase.rpc('submit_receipt', {
    target_store: receipt.storeId,
    bought_on: receipt.date,
    photo_path: path,
    items: receipt.items,
  })
  if (error) {
    // Nothing was saved, so the photo must not stay behind. If this fails
    // too, an Admin's browser removes it later (receipt_photos_to_delete).
    await bucket.remove([path]).catch(() => {})
    throw new Error(error.message)
  }
}

// The logged-in User's own submissions, newest first. RLS returns only
// their own rows (an Admin would get everyone's, so we also filter by user).
export async function loadMySubmissions(userId: string): Promise<Submission[]> {
  const { data, error } = await supabase
    .from('price_submissions')
    // products(name) and stores(name): the names come along in the same request
    // new_name: the name the User typed for a new Product (ticket 15)
    .select('id, product_id, new_name, price, seen_on, status, created_at, products(name), stores(name)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)

  // Each submission has exactly one Product and one Store, so Supabase returns
  // them as one object each. Without generated database types the library
  // guesses a list, so we describe the real shape here.
  const rows = data as unknown as {
    id: number
    product_id: number | null
    new_name: string | null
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
    isNewProduct: row.new_name !== null,
    // Approved: the real Product's name (it may be an existing Product the
    // Admin linked to). Before that, a new Product shows the typed name.
    productName: row.products?.name ?? row.new_name ?? 'Unknown product',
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
  productId: number | null // null: a new Product that is not approved yet (ticket 15)
  newProduct: NewProduct | null // what the User typed for a new Product; null for an existing one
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
  receipt: ReceiptInfo | null // null: sent without a receipt (ticket 17)
  receiptLine: string | null // the name OCR read on the receipt (ticket 19)
}

// The queue uses the same shape.
export type PendingSubmission = AdminSubmission

// A new Product as the User submitted it (ticket 15)
export type NewProduct = {
  name: string
  brand: string
  category: string
  sizeLabel: string // e.g. "0.5 l", written the same way as the database does
  barcode: string | null
}

const ADMIN_COLUMNS =
  'id, product_id, store_id, price, seen_on, created_at, status, reviewed_at, user_id, reviewed_by, ' +
  'new_name, new_brand, new_category, new_size, new_unit, new_barcode, receipt_line, ' +
  'products(name, brand, size_label), stores(name), receipt_submissions(id, image_path)'

// One Product and one Store per submission (see loadMySubmissions), so we
// describe the real shape the library cannot guess.
type AdminRow = {
  id: number
  product_id: number | null
  new_name: string | null
  new_brand: string | null
  new_category: string | null
  new_size: number | string | null // numeric columns can arrive as text
  new_unit: string | null
  new_barcode: string | null
  receipt_line: string | null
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
  receipt_submissions: { id: number; image_path: string | null } | null
}

function toAdminSubmission(row: AdminRow): AdminSubmission {
  const newProduct: NewProduct | null =
    row.new_name === null
      ? null
      : {
          name: row.new_name,
          brand: row.new_brand ?? '',
          category: row.new_category ?? '',
          // Number() drops extra zeros ("0.500" → 0.5), like trim_scale in the database
          sizeLabel: `${Number(row.new_size)} ${row.new_unit}`,
          barcode: row.new_barcode,
        }
  // Once a new Product is approved, the row points to the real Product, so
  // its name is shown; before that, the name the User typed.
  const product = row.products ?? (newProduct && { name: newProduct.name, brand: newProduct.brand, size_label: newProduct.sizeLabel })
  return {
    id: row.id,
    productId: row.product_id,
    newProduct,
    productName: product?.name ?? 'Unknown product',
    productDetails: [product?.brand, product?.size_label].filter(Boolean).join(' · '),
    storeId: row.store_id,
    storeName: row.stores?.name ?? row.store_id,
    price: Number(row.price), // numeric columns can arrive as text
    seenOn: row.seen_on,
    createdAt: row.created_at,
    status: row.status,
    reviewedAt: row.reviewed_at,
    userId: row.user_id,
    reviewedBy: row.reviewed_by,
    receipt: row.receipt_submissions && {
      id: row.receipt_submissions.id,
      photoPath: row.receipt_submissions.image_path,
    },
    receiptLine: row.receipt_line,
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
    .order('id') // the lines of one receipt are sent at the same moment: keep their order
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

// Approve a new-Product submission (ticket 15):
//   linkTo null:   create a new Product from what the User typed
//   linkTo set:    use that existing Product instead (no duplicate)
// Either way the Price is added, all in one database function. Rejecting a
// new Product is done with reviewSubmission(id, false), like any submission.
// Returns the id of the created or linked Product.
export async function reviewNewProduct(id: number, linkTo: number | null): Promise<number> {
  const { data, error } = await supabase.rpc('review_new_product', { submission_id: id, link_to: linkTo })
  if (error) throw new Error(error.message)
  return data as number
}

// Existing Products a new-Product submission may be the same as: every
// Product in its category, plus any Product with the same barcode (it may
// be filed under another category). likelyProducts.ts picks the best ones.
export async function loadLinkCandidates(newProduct: NewProduct): Promise<CandidateProduct[]> {
  const columns = 'id, name, brand, size_label, barcode'
  const inCategory = await supabase.from('products').select(columns).eq('category', newProduct.category).limit(1000)
  if (inCategory.error) throw new Error(inCategory.error.message)
  const candidates: CandidateProduct[] = inCategory.data

  if (newProduct.barcode) {
    const sameBarcode = await supabase.from('products').select(columns).eq('barcode', newProduct.barcode)
    if (sameBarcode.error) throw new Error(sameBarcode.error.message)
    for (const product of sameBarcode.data) {
      if (!candidates.some((c) => c.id === product.id)) candidates.push(product)
    }
  }
  return candidates
}

// An Admin enters or corrects a price directly (ticket 16), for a Store
// without a scraped price for this Product (for example Konzum). It skips the
// queue and is shown right away. A correction is simply a newer price.
// The database checks the rules again (admin_set_price in
// supabase/migrations/20261218190000_admin_price_entry.sql).
export async function setAdminPrice(entry: { productId: number; storeId: string; price: number }): Promise<void> {
  const { error } = await supabase.rpc('admin_set_price', {
    target_product: entry.productId,
    target_store: entry.storeId,
    new_price: entry.price,
  })
  if (error) throw new Error(error.message)
}

// ---- Receipt photos (ticket 17) --------------------------------------------

// Gets a receipt photo from the private bucket. There is no public address:
// Storage checks that the person asking is its User or an Admin.
export async function loadReceiptPhoto(path: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from('receipts').download(path)
  if (error) throw new Error(error.message)
  return data
}

// Deletes the photos of receipts with no line waiting, and photos that were
// left without a receipt. The database makes the list and checks every
// deletion again, so a photo that is still needed cannot be deleted.
// Only the photo goes: the receipt and its lines stay.
// Returns the ids of the receipts whose photo is gone now.
export async function deleteFinishedReceiptPhotos(): Promise<number[]> {
  const list = await supabase.rpc('receipt_photos_to_delete')
  if (list.error) throw new Error(list.error.message)
  const photos = list.data as { receipt_id: number | null; photo_path: string }[]
  if (photos.length === 0) return []

  // 1. The photos themselves. Already deleted ones are simply skipped.
  const removed = await supabase.storage.from('receipts').remove(photos.map((photo) => photo.photo_path))
  if (removed.error) throw new Error(removed.error.message)

  // 2. Empty the path on their receipts. The database allows this only when
  //    the photo is really gone; a receipt it refuses is on the next list.
  const receiptIds = photos.flatMap((photo) => (photo.receipt_id === null ? [] : [photo.receipt_id]))
  if (receiptIds.length === 0) return []
  const cleared = await supabase
    .from('receipt_submissions')
    .update({ image_path: null })
    .in('id', receiptIds)
    .select('id')
  if (cleared.error) throw new Error(cleared.error.message)
  return cleared.data.map((receipt) => receipt.id as number)
}

// The receipt names an Admin approved for one Store (ticket 19). The app
// compares them with the lines of a new receipt (receiptSuggestions.ts).
export async function loadReceiptAliases(storeId: string): Promise<ReceiptAlias[]> {
  const { data, error } = await supabase
    .from('receipt_aliases')
    .select('store_id, receipt_line, product_id, updated_at')
    .eq('store_id', storeId)
  if (error) throw new Error(error.message)
  return data.map((row) => ({
    storeId: row.store_id,
    receiptLine: row.receipt_line,
    productId: row.product_id,
    updatedAt: row.updated_at,
  }))
}

