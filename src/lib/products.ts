// Reading Products for search, category browsing and product details.
// Only the products table is used here, so prices cannot show up, and
// Listings that are not matched to a Product are never included.
import { categoryName, findSubcategory, localName, subcategoryOfOstaloType, type Subcategory } from './categories'
import { ATTRIBUTE_VALUES_EN } from '../i18n/attributes'
import type { Language } from './translate'
import { OTHER_TYPE, ostaloType } from './ostaloTypes'
import { multiStoreCount, sortProductsByStores } from './productOrder'
import { supabase } from './supabase'

export type Product = {
  id: number
  name: string
  brand: string | null
  category: string
  variant_key: string // the comparison group, e.g. "mlijeko|masnoća=2.8%|bio=obično"
  attrs: Record<string, string>
  size_label: string | null
  barcode: string | null
  listings: { image_url: string | null; store_id: string }[] // the picture, and which Stores sell it
}

export type ProductGroup = {
  key: string
  title: string // e.g. "Mlijeko 2.8% · trajno (UHT)"
  products: Product[]
}

// From the Listings only the picture address is read, never a price.
// "!inner" leaves out Products that no longer have any Listing (the matcher
// never deletes a Product when its Listings move to another one).
const COLUMNS =
  'id, name, brand, category, variant_key, attrs, size_label, barcode, listings!inner(image_url, store_id)'

// The first picture any of the Product's Listings has, if there is one.
export function productImage(product: Product): string | null {
  return product.listings.find((listing) => listing.image_url)?.image_url ?? null
}

// Supabase returns at most 1000 rows per request by default.
const PAGE_SIZE = 1000

// Must treat text the same way as the search_text column in the database
// (supabase/migrations/20261213192125_add_product_search_text.sql).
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

// Finds Products whose name, brand or category contains every typed word.
export async function searchProducts(text: string): Promise<Product[]> {
  const words = foldSearch(text)
    .replace(/[%_*\\]/g, ' ') // these mean "anything" in a database search
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return []

  return readAllPages(async (from, to) => {
    let query = supabase.from('products').select(COLUMNS)
    for (const word of words) query = query.ilike('search_text', `%${word}%`)
    return query.order('name').order('id').range(from, to)
  })
}

// Every Product, for the suggestions on the receipt page (ticket 18).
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

// The Products of one subcategory: the ones saved with its category, and the
// older ones the scraper put into "Ostalo" that the word rules (ostaloTypes.ts)
// place here. The word rules have no database query, so all of "Ostalo" is
// read and the types are picked here.
export async function productsInSubcategory(sub: Subcategory): Promise<Product[]> {
  const own = sub.category === 'ostalo' ? [] : await productsInCategory(sub.category)
  if (sub.legacyTypes.length === 0) return own
  const leftovers = (await productsInCategory('ostalo')).filter((product) =>
    sub.legacyTypes.includes(ostaloType(foldSearch(product.name))),
  )
  return [...own, ...leftovers]
}

// null = there is no Product with this id.
export async function getProduct(id: number): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select(COLUMNS)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as Product | null
}

// The Product with this barcode (the Scan page). null = no Product has it.
// A barcode is unique among Products (a database rule), so there is at most one.
export async function getProductByBarcode(barcode: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select(COLUMNS)
    .eq('barcode', barcode)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as Product | null
}

// Asks for one page after another until a page comes back that is not full.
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

// A readable name made from the comparison group, e.g. "Mlijeko 3.2% · svježe".
// Unknown values and the ordinary "obično" are left out. Every other value is
// kept, so that two groups do not get the same name.
// In English, the category and the attribute values are translated
// ("Flour wheat T-500"); the Product names themselves never are.
export function groupTitle(variantKey: string, language: Language = 'bs'): string {
  const [categoryId, ...attributes] = variantKey.split('|')
  const values = attributes
    .map((attribute) => {
      const [name, value] = attribute.split('=')
      // yes/no attributes ("integralna=da"): show the name for yes, nothing for no
      if (value === 'da') return name
      if (value === 'ne') return ''
      return value
    })
    .filter((value) => value && !value.includes('nepoznato') && value !== 'obično')
    .map((value) => (language === 'en' ? (ATTRIBUTE_VALUES_EN[value] ?? value) : value))
  return [categoryName(categoryId, language), values.join(' · ')].filter(Boolean).join(' ')
}

// The key of the "Razno" group (see the key in groupByComparisonGroup)
const LEFTOVERS_KEY = `ostalo|${OTHER_TYPE}`

// The title of an "Ostalo" group without its own subcategory: "Razno" has
// an English name; any other type stays as it is.
function ostaloTitle(type: string, language: Language): string {
  const razno = findSubcategory('razno')
  return type === OTHER_TYPE && razno ? localName(razno, language) : type
}

// Puts interchangeable Products into one group, groups in A-Z order.
// "Ostalo" has no comparison groups, so its Products are grouped by type.
export function groupByComparisonGroup(products: Product[], language: Language = 'bs'): ProductGroup[] {
  const groups = new Map<string, ProductGroup>()
  for (const product of products) {
    const type = product.category === 'ostalo' ? ostaloType(foldSearch(product.name)) : null
    // An Ostalo product that belongs to a subcategory joins the group a User's
    // Product in that subcategory has (its variant_key is the category id), so
    // the subcategory shows one group, not two with the same name.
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
  // Products sold by more Stores come first inside a group, and groups with more
  // of them come first, so what can be compared is at the top.
  for (const group of groups.values()) group.products = sortProductsByStores(group.products)
  return [...groups.values()].sort(
    (a, b) =>
      // the leftovers ("Razno") always come last; found by the key, because
      // the title is translated ("Miscellaneous")
      Number(a.key === LEFTOVERS_KEY) - Number(b.key === LEFTOVERS_KEY) ||
      multiStoreCount(b.products) - multiStoreCount(a.products) ||
      a.title.localeCompare(b.title, 'bs', { numeric: true }),
  )
}
