import { categoryName, findSubcategory, localName, subcategoryOfOstaloType, type Subcategory } from './categories'
import { groupTitle } from './groupTitle'
import type { Language } from './translate'
import { OTHER_TYPE, ostaloType } from './ostaloTypes'
import { multiStoreCount, sortProductsByStores } from './productOrder'
import { supabase } from './supabase'

export { groupTitle }

export type Product = {
  id: number
  name: string
  brand: string | null
  category: string
  variant_key: string
  attrs: Record<string, string>
  size_label: string | null
  barcode: string | null
  listings: { image_url: string | null; store_id: string }[]
}

export type ProductGroup = {
  key: string
  title: string
  products: Product[]
}

const COLUMNS =
  'id, name, brand, category, variant_key, attrs, size_label, barcode, listings!inner(image_url, store_id)'

export function productImage(product: Product): string | null {
  return product.listings.find((listing) => listing.image_url)?.image_url ?? null
}

const PAGE_SIZE = 1000

export function foldSearch(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'd')
    .replace(/dj/g, 'd')
}

export async function searchProducts(text: string): Promise<Product[]> {
  const words = foldSearch(text)
    .replace(/[%_*\\]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return []

  return readAllPages(async (from, to) => {
    let query = supabase.from('products').select(COLUMNS)
    for (const word of words) query = query.ilike('search_text', `%${word}%`)
    return query.order('name').order('id').range(from, to)
  })
}

export async function loadAllProducts(): Promise<Product[]> {
  return readAllPages(async (from, to) => supabase.from('products').select(COLUMNS).order('id').range(from, to))
}

export async function productsInCategory(categoryId: string): Promise<Product[]> {
  return readAllPages(async (from, to) =>
    supabase
      .from('products')
      .select(COLUMNS)
      .eq('category', categoryId)
      .order('name')
      .order('id')
      .range(from, to),
  )
}

export async function productsInSubcategory(sub: Subcategory): Promise<Product[]> {
  const own = sub.category === 'ostalo' ? [] : await productsInCategory(sub.category)
  if (sub.legacyTypes.length === 0) return own
  const leftovers = (await productsInCategory('ostalo')).filter((product) =>
    sub.legacyTypes.includes(ostaloType(foldSearch(product.name))),
  )
  return [...own, ...leftovers]
}

export async function getProduct(id: number): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select(COLUMNS)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as Product | null
}

export async function getProductByBarcode(barcode: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select(COLUMNS)
    .eq('barcode', barcode)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as Product | null
}

async function readAllPages(
  readPage: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>,
): Promise<Product[]> {
  const all: Product[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await readPage(from, from + PAGE_SIZE - 1)
    if (error) throw new Error(error.message)
    const page = (data ?? []) as Product[]
    all.push(...page)
    if (page.length < PAGE_SIZE) return all
  }
}

const LEFTOVERS_KEY = `ostalo|${OTHER_TYPE}`

function ostaloTitle(type: string, language: Language): string {
  const razno = findSubcategory('razno')
  return type === OTHER_TYPE && razno ? localName(razno, language) : type
}

export function groupByComparisonGroup(products: Product[], language: Language = 'bs'): ProductGroup[] {
  const groups = new Map<string, ProductGroup>()
  for (const product of products) {
    const type = product.category === 'ostalo' ? ostaloType(foldSearch(product.name)) : null
    const owner = type ? subcategoryOfOstaloType(type) : undefined
    const key = owner ? owner.category : type ? `ostalo|${type}` : product.variant_key
    let group = groups.get(key)
    if (!group) {
      group = {
        key,
        title: owner ? categoryName(owner.category, language) : type ? ostaloTitle(type, language) : groupTitle(product.variant_key, language),
        products: [],
      }
      groups.set(key, group)
    }
    group.products.push(product)
  }
  for (const group of groups.values()) group.products = sortProductsByStores(group.products)
  return [...groups.values()].sort(
    (a, b) =>
      Number(a.key === LEFTOVERS_KEY) - Number(b.key === LEFTOVERS_KEY) ||
      multiStoreCount(b.products) - multiStoreCount(a.products) ||
      a.title.localeCompare(b.title, 'bs', { numeric: true }),
  )
}
