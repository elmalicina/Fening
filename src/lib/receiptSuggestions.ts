import { diceSimilarity, nameTokens } from '../../scrapers/lib/normalize.ts'
import { parseSize, sizeKey } from '../../scrapers/lib/size.ts'

export type SuggestionProduct = {
  id: number
  name: string
  brand: string | null
  size_label: string | null
}

export type PreparedProduct<P> = { product: P; words: string[]; size: string | null }

const MIN_SHORT_WORD = 3
const SIZE_BONUS = 0.2
const SHORTENED_PENALTY = 0.05
const MIN_SCORE = 0.35

const toWords = (name: string) => [...new Set(nameTokens(name).map((word) => word.replace('%', '')))]

export function prepareProducts<P extends SuggestionProduct>(products: P[]): PreparedProduct<P>[] {
  return products.map((product) => ({
    product,
    words: toWords(`${product.name} ${product.brand ?? ''}`),
    size: sizeKey(parseSize(product.size_label ?? product.name)),
  }))
}

const isWord = (text: string) => /^[a-z]+$/.test(text)

function fits(a: string, b: string): boolean {
  if (!isWord(a) || !isWord(b) || Math.min(a.length, b.length) < MIN_SHORT_WORD) return false
  return a.startsWith(b) || b.startsWith(a)
}

export function suggestProducts<P extends SuggestionProduct>(
  receiptName: string,
  products: PreparedProduct<P>[],
  limit = 5,
): P[] {
  const receiptWords = toWords(receiptName)
  const receiptSize = sizeKey(parseSize(receiptName))

  const scored = products.map(({ product, words, size }) => {
    const fullWords = receiptWords.map((word) =>
      words.includes(word) ? word : (words.find((other) => fits(word, other)) ?? word),
    )
    if (!fullWords.some((word) => isWord(word) && words.includes(word))) return { product, score: 0 }

    const shortened = fullWords.filter((word, i) => word !== receiptWords[i]).length
    const nameScore = diceSimilarity(fullWords, words) - shortened * SHORTENED_PENALTY
    if (nameScore < MIN_SCORE) return { product, score: 0 }
    if (!receiptSize || !size) return { product, score: nameScore }
    return { product, score: nameScore + (receiptSize === size ? SIZE_BONUS : -SIZE_BONUS) }
  })

  return scored
    .filter((item) => item.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.product.id - b.product.id)
    .slice(0, limit)
    .map((item) => item.product)
}

export type ReceiptAlias = {
  storeId: string
  receiptLine: string
  productId: number
  updatedAt: string
}

export function receiptKey(name: string): string {
  return `${toWords(name).sort().join(' ')}|${sizeKey(parseSize(name)) ?? ''}`
}

export function aliasProductId(receiptName: string, storeId: string, aliases: ReceiptAlias[]): number | null {
  const key = receiptKey(receiptName)
  let newest: ReceiptAlias | null = null
  for (const alias of aliases) {
    if (alias.storeId !== storeId || receiptKey(alias.receiptLine) !== key) continue
    if (!newest || alias.updatedAt > newest.updatedAt) newest = alias
  }
  return newest?.productId ?? null
}

export function suggestWithAlias<P extends SuggestionProduct>(
  receiptName: string,
  storeId: string,
  products: PreparedProduct<P>[],
  aliases: ReceiptAlias[],
  limit = 5,
): { products: P[]; fromAlias: boolean } {
  const suggested = suggestProducts(receiptName, products, limit)
  const aliasId = aliasProductId(receiptName, storeId, aliases)
  const remembered = aliasId === null ? undefined : products.find((p) => p.product.id === aliasId)?.product
  if (!remembered) return { products: suggested, fromAlias: false }
  const others = suggested.filter((product) => product.id !== remembered.id)
  return { products: [remembered, ...others].slice(0, limit), fromAlias: true }
}
