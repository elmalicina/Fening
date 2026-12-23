// The database side of the Admin "Missing brands" tab (ticket 20): reading the
// brands and the Products without one, adding a brand, and setting a Product's
// brand. Only Admins can do these; the database checks it again (RLS, see
// supabase/migrations/20261219144303_add_brands_table.sql and
// 20261219152223_product_brand_source.sql).
import type { Brand } from './brands'
import { words } from './likelyProducts'
import { foldSearch } from './products'
import { supabase } from './supabase'
import { translate, type Language } from './translate.ts'

export const PAGE_SIZE = 50

// A Product that has no brand yet.
export type BrandlessProduct = {
  id: number
  name: string
  category: string
  sizeLabel: string | null
  imageUrl: string | null // the first picture any of its Listings has
}

type BrandlessRow = {
  id: number
  name: string
  category: string
  size_label: string | null
  listings: { image_url: string | null }[]
}

export async function loadBrands(): Promise<Brand[]> {
  const { data, error } = await supabase.from('brands').select('id, name, aliases').order('name')
  if (error) throw new Error(error.message)
  return data as Brand[]
}

// Products with no brand that nobody has decided about ("auto": not set by an
// Admin, not marked "no brand, on purpose"). `filter` is what the Admin typed;
// every word of it must be in the name (like search: no diacritics needed).
// `total` is how many there are in all, `rows` only the first `limit`.
export async function loadBrandlessProducts(
  filter: string,
  limit: number,
): Promise<{ rows: BrandlessProduct[]; total: number }> {
  let query = supabase
    .from('products')
    .select('id, name, category, size_label, listings(image_url)', { count: 'exact' })
    .is('brand', null)
    .eq('brand_source', 'auto')
  for (const word of foldSearch(filter).replace(/[%_*\\]/g, ' ').split(/\s+/).filter(Boolean)) {
    query = query.ilike('search_text', `%${word}%`)
  }
  const { data, error, count } = await query.order('name').order('id').range(0, limit - 1)
  if (error) throw new Error(error.message)
  return {
    rows: (data as BrandlessRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      sizeLabel: row.size_label,
      imageUrl: row.listings.find((listing) => listing.image_url)?.image_url ?? null,
    })),
    total: count ?? 0,
  }
}

// A brand that is not in the list yet. Its name is also its first spelling,
// written the way the matcher compares names (the matcher folds it again).
// Throws a short message when the brand already exists.
export async function addBrand(name: string, language: Language = 'en'): Promise<Brand> {
  const clean = name.trim()
  const { data, error } = await supabase
    .from('brands')
    .insert({ name: clean, aliases: [[...words(clean)].join(' ')] })
    .select('id, name, aliases')
    .single()
  if (error) {
    // 23505 = the name is already taken (the same letters, any capitals)
    throw new Error(error.code === '23505' ? translate(language, 'brands.exists', { brand: clean }) : error.message)
  }
  return data as Brand
}

// The Admin chose this brand: the next `npm run match` keeps it.
export async function setProductBrand(productId: number, brandName: string, language: Language = 'en'): Promise<void> {
  await updateProduct(productId, { brand: brandName, brand_source: 'admin' }, language)
}

// "No brand, on purpose" (for example fruit and vegetables).
export async function markNoBrand(productId: number, language: Language = 'en'): Promise<void> {
  await updateProduct(productId, { brand: null, brand_source: 'none' }, language)
}

async function updateProduct(
  productId: number,
  values: { brand: string | null; brand_source: string },
  language: Language,
) {
  const { data, error } = await supabase.from('products').update(values).eq('id', productId).select('id')
  if (error) throw new Error(error.message)
  // Row Level Security does not give an error when it refuses: it changes 0 rows
  if (!data || data.length === 0) throw new Error(translate(language, 'brands.notSaved'))
}

// About how many Products have this spelling in their name. It is only a
// preview for the Admin, so it counts names that contain the letters (the
// matcher compares whole words, so the real number can be a little lower).
export async function countProductsWithSpelling(spelling: string): Promise<number> {
  const safe = spelling.replace(/[%_*\\]/g, ' ').trim()
  const { count, error } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .ilike('search_text', `%${safe}%`)
  if (error) throw new Error(error.message)
  return count ?? 0
}

// Saves the full list of spellings of a brand. The next `npm run match` uses it.
export async function saveSpellings(brandId: number, aliases: string[], language: Language = 'en'): Promise<void> {
  const { data, error } = await supabase.from('brands').update({ aliases }).eq('id', brandId).select('id')
  if (error) throw new Error(error.message)
  // Row Level Security does not give an error when it refuses: it changes 0 rows
  if (!data || data.length === 0) throw new Error(translate(language, 'brands.spellingNotSaved'))
}
