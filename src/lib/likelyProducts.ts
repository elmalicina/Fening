export type SubmittedProduct = {
  name: string
  brand: string
  sizeLabel: string
  barcode: string | null
}

export type CandidateProduct = {
  id: number
  name: string
  brand: string | null
  size_label: string | null
  barcode: string | null
}

export function words(text: string): Set<string> {
  const folded = text
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'd')
    .replace(/,/g, '.')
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
      return { product, score: Infinity }
    }
    const have = words(`${product.brand ?? ''} ${product.name}`)
    let score = 0
    for (const word of wanted) if (have.has(word)) score++
    if (score > 0 && product.size_label === submitted.sizeLabel) score++
    return { product, score }
  })

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.product.id - b.product.id)
    .slice(0, limit)
    .map((item) => item.product)
}
