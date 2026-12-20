// Ticket 18: which Products may a receipt line be? "MLIJ.DUK.2,8%1L" should
// suggest Dukat milk, 2.8%, 1 l. This file only ranks; it never asks Supabase,
// so it is easy to test (receiptSuggestions.test.ts). The User always chooses.
//
// The names are taken apart with the scraper's own code, so the app and the
// scraper read a name the same way. The rules, kept simple:
// - Receipts shorten words, so "mlij" fits "mlijeko" (see fits()).
// - The score is the share of words the two names have in common.
// - The same package size adds to the score, another size takes away from it.
// - A number alone ("2.8%") is not enough: at least one real word must fit.
import { diceSimilarity, nameTokens } from '../../scrapers/lib/normalize.ts'
import { parseSize, sizeKey } from '../../scrapers/lib/size.ts'

// The parts of a Product the ranking needs
export type SuggestionProduct = {
  id: number
  name: string
  brand: string | null
  size_label: string | null
}

// A Product with its name already taken apart. There are thousands of
// Products, so this is done once and not again for every receipt line.
export type PreparedProduct<P> = { product: P; words: string[]; size: string | null }

const MIN_SHORT_WORD = 3 // shorter than this fits too many words
const SIZE_BONUS = 0.2
const SHORTENED_PENALTY = 0.05 // "sir" is more likely "sir" than the beginning of "siroki"
const MIN_SCORE = 0.35 // below this, a suggestion is mostly a coincidence

// "2.8%" and "2.8" are the same number
const toWords = (name: string) => [...new Set(nameTokens(name).map((word) => word.replace('%', '')))]

export function prepareProducts<P extends SuggestionProduct>(products: P[]): PreparedProduct<P>[] {
  return products.map((product) => ({
    product,
    words: toWords(`${product.name} ${product.brand ?? ''}`),
    // read again from the label, so "0.5 l" and "500 ml" become the same size
    size: sizeKey(parseSize(product.size_label ?? product.name)),
  }))
}

const isWord = (text: string) => /^[a-z]+$/.test(text)

// One word is the beginning of the other: "mlij" and "mlijeko".
// Never for numbers: 10 is not the beginning of 100.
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
    // Write the shortened words out the way this Product does, so that
    // diceSimilarity, which counts only equal words, can compare them
    const fullWords = receiptWords.map((word) =>
      words.includes(word) ? word : (words.find((other) => fits(word, other)) ?? word),
    )
    if (!fullWords.some((word) => isWord(word) && words.includes(word))) return { product, score: 0 }

    // Dice: 1 = all words the same, 0 = none. Words written out count a bit less.
    const shortened = fullWords.filter((word, i) => word !== receiptWords[i]).length
    const nameScore = diceSimilarity(fullWords, words) - shortened * SHORTENED_PENALTY
    // Checked before the size counts: the same size cannot rescue a poor name
    if (nameScore < MIN_SCORE) return { product, score: 0 }
    if (!receiptSize || !size) return { product, score: nameScore } // a size is unknown
    return { product, score: nameScore + (receiptSize === size ? SIZE_BONUS : -SIZE_BONUS) }
  })

  return scored
    .filter((item) => item.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.product.id - b.product.id) // ties: the older Product first
    .slice(0, limit)
    .map((item) => item.product)
}

// Ticket 19: receipt aliases. When an Admin approves a receipt line linked to
// a Product, the database remembers that Store's receipt name for it
// (supabase/migrations/20261220220604_receipt_aliases.sql). That Product is
// then suggested first for the same name at the same Store.
export type ReceiptAlias = {
  storeId: string
  receiptLine: string // exactly as it was read
  productId: number
  updatedAt: string // when it was last approved
}

// Two receipt names count as the same when their words and package size are:
// "MLIJ.DUK.2,8%1L" and "mlij duk 2,8% 1l" both become "2.8 duk mlij|1l".
// The size is kept, so "MILKA 100G" and "MILKA 300G" stay different.
export function receiptKey(name: string): string {
  return `${toWords(name).sort().join(' ')}|${sizeKey(parseSize(name)) ?? ''}`
}

// The Product remembered for this name at this Store, or null. If several
// spellings of one name were approved, the newest approval wins.
export function aliasProductId(receiptName: string, storeId: string, aliases: ReceiptAlias[]): number | null {
  const key = receiptKey(receiptName)
  let newest: ReceiptAlias | null = null
  for (const alias of aliases) {
    if (alias.storeId !== storeId || receiptKey(alias.receiptLine) !== key) continue
    if (!newest || alias.updatedAt > newest.updatedAt) newest = alias
  }
  return newest?.productId ?? null
}

// Suggestions for one line: the remembered Product first (even if its name
// looks different), then the usual suggestions without it.
// fromAlias says whether the first one came from an earlier receipt.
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
