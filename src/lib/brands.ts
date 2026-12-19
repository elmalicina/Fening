// Brand suggestions for the Admin "Missing brands" tab (ticket 20).
// Only plain functions here, no Supabase, so they are easy to test
// (brands.test.ts). The database part is in brandAdmin.ts.
import { words } from './likelyProducts.ts'

// One row of the `brands` table. "aliases" are the spellings found in product
// names (lowercase, without č, ć, š, ž, đ).
export type Brand = { id: number; name: string; aliases: string[] }

// Two words fit when they are the same, or one starts with the other
// (at least 4 letters, so a typo or a cut-off name still fits).
function close(a: string, b: string): boolean {
  return a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)))
}

// The brands that may be the one in a product name, best fit first.
// A fit is a word of the brand's name or spellings that is also in the name.
export function suggestBrands(productName: string, brands: Brand[], limit = 5): Brand[] {
  const nameWords = [...words(productName)]
  return brands
    .map((brand) => {
      const brandWords = new Set([...words(brand.name), ...brand.aliases.flatMap((alias) => [...words(alias)])])
      const score = [...brandWords].filter((word) => nameWords.some((nameWord) => close(nameWord, word))).length
      return { brand, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.brand.name.localeCompare(b.brand.name, 'bs'))
    .slice(0, limit)
    .map((item) => item.brand)
}

// The brand with this name, however it was typed (capitals, spaces, diacritics).
// undefined = a new brand.
export function findBrand(typed: string, brands: Brand[]): Brand | undefined {
  const key = (text: string) => [...words(text)].join(' ')
  const wanted = key(typed)
  return wanted ? brands.find((brand) => key(brand.name) === wanted) : undefined
}
