// Ticket 15: before an Admin creates a new Product, show the existing
// Products it may be the same as, so they can link instead of making a
// duplicate. This file only ranks; it never asks Supabase, so it is easy to
// test (likelyProducts.test.ts).
//
// The rules, kept simple:
// - The same barcode means the same Product: always first.
// - Otherwise count how many words of the submitted brand and name the
//   Product also has (č = c, etc., like search). The same package size
//   counts as one extra word.
// - Products with no shared word are left out; at most `limit` are shown.

// Words of the submitted Product, as the Admin sees it
export type SubmittedProduct = {
  name: string
  brand: string
  sizeLabel: string // e.g. "0.5 l"
  barcode: string | null
}

// The parts of an existing Product the ranking needs
export type CandidateProduct = {
  id: number
  name: string
  brand: string | null
  size_label: string | null
  barcode: string | null
}

// Lowercase, no diacritics, split into words. Very short words ("i", "s")
// and the % sign say little, so they are left out.
export function words(text: string): Set<string> {
  const folded = text
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'd')
    .replace(/,/g, '.') // "2,8" and "2.8" are the same number
  return new Set(folded.split(/[^a-z0-9.]+/).filter((word) => word.length >= 2))
}

export function rankLikelyProducts<P extends CandidateProduct>(
  submitted: SubmittedProduct,
  products: P[],
  limit = 5,
): P[] {
  const wanted = words(`${submitted.brand} ${submitted.name}`)

  const scored = products.map((product) => {
    if (submitted.barcode && product.barcode === submitted.barcode) {
      return { product, score: Infinity } // the same barcode: surely the same Product
    }
    const have = words(`${product.brand ?? ''} ${product.name}`)
    let score = 0
    for (const word of wanted) if (have.has(word)) score++
    if (score > 0 && product.size_label === submitted.sizeLabel) score++ // same size: a bit more likely
    return { product, score }
  })

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.product.id - b.product.id) // ties: the older Product first
    .slice(0, limit)
    .map((item) => item.product)
}
