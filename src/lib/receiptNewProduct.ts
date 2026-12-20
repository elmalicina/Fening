// When a User chooses "New product" for a line OCR read, the name on the
// receipt fills in what it can: "JOGURT DUKAT 0,5L" gives the name "Jogurt",
// the brand "Dukat" and the size 500 ml. The category is never guessed. A brand
// Fening does not know is guessed (see guessBrand), so the User must check it.
// Only plain functions, so they are easy to test (receiptNewProduct.test.ts).
import { BRANDS, type Brand } from '../../scrapers/lib/brands.ts'
import { detectBrand, normalizeText } from '../../scrapers/lib/normalize.ts'
import { parseSize } from '../../scrapers/lib/size.ts'
import { MAIN_CATEGORIES } from './categories.ts'
import type { NewProductDraft } from './receiptForm.ts'
import type { PreparedProduct } from './receiptSuggestions.ts'

// What is needed of the Products in Fening: their words and brands
type KnownProduct = Pick<PreparedProduct<{ brand: string | null }>, 'product' | 'words'>

type FoundDetails = Pick<NewProductDraft, 'name' | 'brand' | 'size' | 'unit'>

// How a size is written, in the order parseSize looks for it
const SIZE_TEXTS = [
  /\d+\s*\/\s*1\b/g, // 10/1
  /\d+(?:[.,]\d+)?\s*(?:kg|grama|gr|g|litar|lit|l|ml|dl|cl)(?![a-zčćšđž])/gi, // 50G, 0,5 L
  /\d+\s*kom\w*/gi, // 10 KOM
]

// The form has one number and one unit, so a multipack ("6X1,5L") and goods
// sold by weight have no size we can fill in.
function findSize(receiptName: string): { size: string; unit: string } | null {
  const found = parseSize(receiptName)
  if (!found || found.packCount !== 1 || found.variableWeight) return null
  const [size, unit] = found.label.split(' ') // "500 ml"
  return { size: size.replace('.', ','), unit } // a comma, the way people type it here
}

// parseSize uses the last size in the name, so that one is taken out
function withoutSize(text: string): string {
  for (const pattern of SIZE_TEXTS) {
    const last = [...text.matchAll(pattern)].at(-1)
    if (last) return `${text.slice(0, last.index)} ${text.slice(last.index + last[0].length)}`
  }
  return text
}

// Takes the words of the brand out, however they are written on the receipt
function withoutBrand(words: string[], alias: string): string[] {
  const brandWords = alias.split(' ')
  const start = words.findIndex((_, i) => brandWords.every((word, j) => normalizeText(words[i + j] ?? '') === word))
  return start === -1 ? words : words.toSpliced(start, brandWords.length)
}

// Words that say what a product is, for goods Fening has few of. Without them
// "CIPS" or "PIVO" would look like a brand.
const ORDINARY_WORDS =
  'cips paprika flips smoki keks vafel desert bombona pivo vino rakija gauda edamer salama kobasica pasteta sunka ' +
  'deterdzent omeksivac sapun sampon gel krema pasta toalet papir maramice ubrus kesa vrecica'

const CATEGORY_NAMES = MAIN_CATEGORIES.flatMap((main) => [main.name, ...main.subcategories.map((sub) => sub.name)])
const GENERAL_WORDS = normalizeText([ORDINARY_WORDS, ...CATEGORY_NAMES].join(' ')).split(' ')

// The scraper's list, and the brands of Products added since ("Snickers")
function allBrands(products: KnownProduct[]): Brand[] {
  const names = new Set(products.map(({ product }) => product.brand ?? ''))
  for (const brand of BRANDS) names.delete(brand.name)
  const added = [...names].map((name) => ({ name, aliases: [normalizeText(name)] }))
  return [...BRANDS, ...added.filter((brand) => brand.aliases[0] !== '')]
}

const isWord = (text: string) => /^[a-z]+$/.test(text)

// "COKOLADA SNICKERS": Fening has products with "cokolada", but none with
// "snickers", so that is probably the brand. Without the Products every word
// would look new, so then nothing is guessed.
// Returns the brand and which word it was.
function guessBrand(
  words: string[],
  products: KnownProduct[],
  brands: Brand[],
): { name: string; index: number } | null {
  if (products.length === 0) return null
  const known = [...new Set([...GENERAL_WORDS, ...products.flatMap((product) => product.words)])].filter(isWord)
  const brandWords = new Set(brands.flatMap((brand) => brand.aliases.flatMap((alias) => alias.split(' '))))
  const plain = words.map(normalizeText)

  // 1. A shortened known brand: "DUK" is Dukat, if only one brand starts with
  //    it and no ordinary word does
  for (const [index, word] of plain.entries()) {
    if (!isWord(word) || word.length < 3) continue
    const fitting = brands.filter((brand) => brand.aliases.some((alias) => alias.startsWith(word)))
    if (fitting.length !== 1) continue
    if (!known.some((other) => other.startsWith(word) && !brandWords.has(other))) return { name: fitting[0].name, index }
  }

  // 2. The first word no Product has, also not shortened or with another ending
  const isKnown = (word: string) =>
    known.some((other) => other.startsWith(word) || (other.length >= 4 && word.startsWith(other)))
  const index = plain.findIndex(
    (word) =>
      isWord(word) &&
      word.length >= 4 &&
      !isKnown(word) &&
      !isKnown(word.replace(/^u/, 'v')), // OCR reads V as U: "URECICA" is "vrecica"
  )
  return index === -1 ? null : { name: capitalize(words[index]), index }
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()

export function readNewProduct(receiptName: string, products: KnownProduct[] = []): FoundDetails {
  const size = findSize(receiptName)
  const brands = allBrands(products)
  const knownBrand = detectBrand(receiptName, brands)

  let words = (size ? withoutSize(receiptName) : receiptName)
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ') // "MLIJ.DUK." has dots for spaces; "2.8" keeps its dot
    .split(/\s+/)
    .filter(Boolean)
  const guess = knownBrand ? null : guessBrand(words, products, brands)
  let rest = words
  if (knownBrand) rest = withoutBrand(words, knownBrand.alias)
  if (guess) rest = words.toSpliced(guess.index, 1)
  if (rest.length > 0) words = rest // "NUTELLA 400G": the brand is also the name

  return {
    name: capitalize(words.join(' ')),
    brand: knownBrand?.name ?? guess?.name ?? '',
    size: size?.size ?? '',
    unit: size?.unit ?? '',
  }
}

// Fills only the empty fields: what the User typed is never changed.
export function fillNewProduct(
  draft: NewProductDraft,
  receiptName: string,
  products: KnownProduct[] = [],
): NewProductDraft {
  const found = readNewProduct(receiptName, products)
  // Size and unit belong together: half from the User and half from the
  // receipt could become "500 l"
  const sizeIsEmpty = !draft.size && !draft.unit
  return {
    ...draft,
    name: draft.name || found.name,
    brand: draft.brand || found.brand,
    size: sizeIsEmpty ? found.size : draft.size,
    unit: sizeIsEmpty ? found.unit : draft.unit,
  }
}
