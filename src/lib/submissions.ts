import type { CandidateProduct } from './likelyProducts'
import type { ReceiptAlias } from './receiptSuggestions'
import type { ReceiptItem } from './receiptForm'
import type { ReceiptInfo } from './review'
import { supabase } from './supabase'

export type SubmissionStatus = 'pending' | 'approved' | 'rejected'

export type Submission = {
  id: number
  productId: number | null
  isNewProduct: boolean
  productName: string
  storeName: string
  price: number
  seenOn: string
  status: SubmissionStatus
  createdAt: string
}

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

export async function submitNewProduct(submission: {
  storeId: string
  category: string
  brand: string
  name: string
  size: number
  unit: string
  barcode: string | null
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

export async function submitReceipt(receipt: {
  userId: string
  photo: Blob
  storeId: string
  date: string
  items: ReceiptItem[]
}): Promise<void> {
  const bucket = supabase.storage.from('receipts')
  const random = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const path = `${receipt.userId}/${random}.jpg`

  const upload = await bucket.upload(path, receipt.photo, { contentType: 'image/jpeg', cacheControl: '0' })
  if (upload.error) throw new Error(upload.error.message)

  const { error } = await supabase.rpc('submit_receipt', {
    target_store: receipt.storeId,
    bought_on: receipt.date,
    photo_path: path,
    items: receipt.items,
  })
  if (error) {
    await bucket.remove([path]).catch(() => {})
    throw new Error(error.message)
  }
}

export async function loadMySubmissions(userId: string): Promise<Submission[]> {
  const { data, error } = await supabase
    .from('price_submissions')
    .select('id, product_id, new_name, price, seen_on, status, created_at, products(name), stores(name)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)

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
    productName: row.products?.name ?? row.new_name ?? 'Unknown product',
    storeName: row.stores?.name ?? 'Unknown store',
    price: Number(row.price),
    seenOn: row.seen_on,
    status: row.status,
    createdAt: row.created_at,
  }))
}

export type AdminSubmission = {
  id: number
  productId: number | null
  newProduct: NewProduct | null
  productName: string
  productDetails: string
  storeId: string
  storeName: string
  price: number
  seenOn: string
  createdAt: string
  status: SubmissionStatus
  reviewedAt: string | null
  userId: string
  reviewedBy: string | null
  receipt: ReceiptInfo | null
  receiptLine: string | null
}

export type PendingSubmission = AdminSubmission

export type NewProduct = {
  name: string
  brand: string
  category: string
  sizeLabel: string
  barcode: string | null
}

const ADMIN_COLUMNS =
  'id, product_id, store_id, price, seen_on, created_at, status, reviewed_at, user_id, reviewed_by, ' +
  'new_name, new_brand, new_category, new_size, new_unit, new_barcode, receipt_line, ' +
  'products(name, brand, size_label), stores(name), receipt_submissions(id, image_path)'

type AdminRow = {
  id: number
  product_id: number | null
  new_name: string | null
  new_brand: string | null
  new_category: string | null
  new_size: number | string | null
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
          sizeLabel: `${Number(row.new_size)} ${row.new_unit}`,
          barcode: row.new_barcode,
        }
  const product = row.products ?? (newProduct && { name: newProduct.name, brand: newProduct.brand, size_label: newProduct.sizeLabel })
  return {
    id: row.id,
    productId: row.product_id,
    newProduct,
    productName: product?.name ?? 'Unknown product',
    productDetails: [product?.brand, product?.size_label].filter(Boolean).join(' · '),
    storeId: row.store_id,
    storeName: row.stores?.name ?? row.store_id,
    price: Number(row.price),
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

export async function loadPendingSubmissions(): Promise<PendingSubmission[]> {
  const { data, error } = await supabase
    .from('price_submissions')
    .select(ADMIN_COLUMNS)
    .eq('status', 'pending')
    .order('created_at')
    .order('id')
  if (error) throw new Error(error.message)
  return (data as unknown as AdminRow[]).map(toAdminSubmission)
}

export async function loadAllSubmissions(): Promise<AdminSubmission[]> {
  const { data, error } = await supabase
    .from('price_submissions')
    .select(ADMIN_COLUMNS)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data as unknown as AdminRow[]).map(toAdminSubmission)
}

export async function reviewSubmission(id: number, approve: boolean): Promise<void> {
  const { error } = await supabase.rpc('review_submission', { submission_id: id, approve })
  if (error) throw new Error(error.message)
}

export async function reviewNewProduct(id: number, linkTo: number | null): Promise<number> {
  const { data, error } = await supabase.rpc('review_new_product', { submission_id: id, link_to: linkTo })
  if (error) throw new Error(error.message)
  return data as number
}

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

export async function setAdminPrice(entry: { productId: number; storeId: string; price: number }): Promise<void> {
  const { error } = await supabase.rpc('admin_set_price', {
    target_product: entry.productId,
    target_store: entry.storeId,
    new_price: entry.price,
  })
  if (error) throw new Error(error.message)
}

export async function loadReceiptPhoto(path: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from('receipts').download(path)
  if (error) throw new Error(error.message)
  return data
}

export async function deleteFinishedReceiptPhotos(): Promise<number[]> {
  const list = await supabase.rpc('receipt_photos_to_delete')
  if (list.error) throw new Error(list.error.message)
  const photos = list.data as { receipt_id: number | null; photo_path: string }[]
  if (photos.length === 0) return []

  const removed = await supabase.storage.from('receipts').remove(photos.map((photo) => photo.photo_path))
  if (removed.error) throw new Error(removed.error.message)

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

