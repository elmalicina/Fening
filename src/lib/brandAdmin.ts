import type { Brand } from './brands'
import { words } from './likelyProducts'
import { foldSearch } from './products'
import { supabase } from './supabase'
import { translate, type Language } from './translate.ts'

export const PAGE_SIZE = 50

export type BrandlessProduct = {
  id: number
  name: string
  category: string
  sizeLabel: string | null
  imageUrl: string | null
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

export async function addBrand(name: string, language: Language = 'en'): Promise<Brand> {
  const clean = name.trim()
  const { data, error } = await supabase
    .from('brands')
    .insert({ name: clean, aliases: [[...words(clean)].join(' ')] })
    .select('id, name, aliases')
    .single()
  if (error) {
    throw new Error(error.code === '23505' ? translate(language, 'brands.exists', { brand: clean }) : error.message)
  }
  return data as Brand
}

export async function setProductBrand(productId: number, brandName: string, language: Language = 'en'): Promise<void> {
  await updateProduct(productId, { brand: brandName, brand_source: 'admin' }, language)
}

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
  if (!data || data.length === 0) throw new Error(translate(language, 'brands.notSaved'))
}

export async function countProductsWithSpelling(spelling: string): Promise<number> {
  const safe = spelling.replace(/[%_*\\]/g, ' ').trim()
  const { count, error } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .ilike('search_text', `%${safe}%`)
  if (error) throw new Error(error.message)
  return count ?? 0
}

export async function saveSpellings(brandId: number, aliases: string[], language: Language = 'en'): Promise<void> {
  const { data, error } = await supabase.from('brands').update({ aliases }).eq('id', brandId).select('id')
  if (error) throw new Error(error.message)
  if (!data || data.length === 0) throw new Error(translate(language, 'brands.spellingNotSaved'))
}
