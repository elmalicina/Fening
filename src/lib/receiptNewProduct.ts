import { BRANDS, type Brand } from '../../scrapers/lib/brands.ts'
import { detectBrand, normalizeText } from '../../scrapers/lib/normalize.ts'
import { parseSize } from '../../scrapers/lib/size.ts'
import { MAIN_CATEGORIES } from './categories.ts'
import type { NewProductDraft } from './receiptForm.ts'
import type { PreparedProduct } from './receiptSuggestions.ts'

type KnownProduct = Pick<PreparedProduct<{ brand: string | null }>, 'product' | 'words'>

type FoundDetails = Pick<NewProductDraft, 'name' | 'brand' | 'size' | 'unit'>

const SIZE_TEXTS = [
  /\d+\s*\/\s*1\b/g,
  /\d+(?:[.,]\d+)?\s*(?:kg|grama|gr|g|litar|lit|l|ml|dl|cl)(?![a-zčćšđž])/gi,
  /\d+\s*kom\w*/gi,
]

function findSize(receiptName: string): { size: string; unit: string } | null {
  const found = parseSize(receiptName)
  if (!found || found.packCount !== 1 || found.variableWeight) return null
  const [size, unit] = found.label.split(' ')
  return { size: size.replace('.', ','), unit }
}

function withoutSize(text: string): string {
  for (const pattern of SIZE_TEXTS) {
    const last = [...text.matchAll(pattern)].at(-1)
    if (last) return `${text.slice(0, last.index)} ${text.slice(last.index + last[0].length)}`
  }
  return text
}

function withoutBrand(words: string[], alias: string): string[] {
  const brandWords = alias.split(' ')
  const start = words.findIndex((_, i) => brandWords.every((word, j) => normalizeText(words[i + j] ?? '') === word))
  return start === -1 ? words : words.toSpliced(start, brandWords.length)
}

const ORDINARY_WORDS =
  'cips paprika flips smoki keks vafel desert bombona pivo vino rakija gauda edamer salama kobasica pasteta sunka ' +
  'deterdzent omeksivac sapun sampon gel krema pasta toalet papir maramice ubrus kesa vrecica'

const CATEGORY_NAMES = MAIN_CATEGORIES.flatMap((main) => [main.name, ...main.subcategories.map((sub) => sub.name)])
const GENERAL_WORDS = normalizeText([ORDINARY_WORDS, ...CATEGORY_NAMES].join(' ')).split(' ')

function allBrands(products: KnownProduct[]): Brand[] {
  const names = new Set(products.map(({ product }) => product.brand ?? ''))
  for (const brand of BRANDS) names.delete(brand.name)
  const added = [...names].map((name) => ({ name, aliases: [normalizeText(name)] }))
  return [...BRANDS, ...added.filter((brand) => brand.aliases[0] !== '')]
}

const isWord = (text: string) => /^[a-z]+$/.test(text)

function guessBrand(
  words: string[],
  products: KnownProduct[],
  brands: Brand[],
): { name: string; index: number } | null {
  if (products.length === 0) return null
  const known = [...new Set([...GENERAL_WORDS, ...products.flatMap((product) => product.words)])].filter(isWord)
  const brandWords = new Set(brands.flatMap((brand) => brand.aliases.flatMap((alias) => alias.split(' '))))
  const plain = words.map(normalizeText)

  for (const [index, word] of plain.entries()) {
    if (!isWord(word) || word.length < 3) continue
    const fitting = brands.filter((brand) => brand.aliases.some((alias) => alias.startsWith(word)))
    if (fitting.length !== 1) continue
    if (!known.some((other) => other.startsWith(word) && !brandWords.has(other))) return { name: fitting[0].name, index }
  }

  const isKnown = (word: string) =>
    known.some((other) => other.startsWith(word) || (other.length >= 4 && word.startsWith(other)))
  const index = plain.findIndex(
    (word) =>
      isWord(word) &&
      word.length >= 4 &&
      !isKnown(word) &&
      !isKnown(word.replace(/^u/, 'v')),
  )
  return index === -1 ? null : { name: capitalize(words[index]), index }
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()

export function readNewProduct(receiptName: string, products: KnownProduct[] = []): FoundDetails {
  const size = findSize(receiptName)
  const brands = allBrands(products)
  const knownBrand = detectBrand(receiptName, brands)

  let words = (size ? withoutSize(receiptName) : receiptName)
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  const guess = knownBrand ? null : guessBrand(words, products, brands)
  let rest = words
  if (knownBrand) rest = withoutBrand(words, knownBrand.alias)
  if (guess) rest = words.toSpliced(guess.index, 1)
  if (rest.length > 0) words = rest

  return {
    name: capitalize(words.join(' ')),
    brand: knownBrand?.name ?? guess?.name ?? '',
    size: size?.size ?? '',
    unit: size?.unit ?? '',
  }
}

export function fillNewProduct(
  draft: NewProductDraft,
  receiptName: string,
  products: KnownProduct[] = [],
): NewProductDraft {
  const found = readNewProduct(receiptName, products)
  const sizeIsEmpty = !draft.size && !draft.unit
  return {
    ...draft,
    name: draft.name || found.name,
    brand: draft.brand || found.brand,
    size: sizeIsEmpty ? found.size : draft.size,
    unit: sizeIsEmpty ? found.unit : draft.unit,
  }
}
