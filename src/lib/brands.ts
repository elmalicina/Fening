import { words } from './likelyProducts.ts'
import { translate, type Language } from './translate.ts'

export type Brand = { id: number; name: string; aliases: string[] }

function close(a: string, b: string): boolean {
  return a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)))
}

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

export function findBrand(typed: string, brands: Brand[]): Brand | undefined {
  const key = (text: string) => [...words(text)].join(' ')
  const wanted = key(typed)
  return wanted ? brands.find((brand) => key(brand.name) === wanted) : undefined
}

export const MAX_SPELLING_LENGTH = 60

export type SpellingCheck = { ok: true; spelling: string } | { ok: false; error: string }

export function checkNewSpelling(typed: string, brand: Brand, brands: Brand[], language: Language = 'en'): SpellingCheck {
  const spelling = [...words(typed)].join(' ')
  if (!spelling) return { ok: false, error: translate(language, 'brands.spellingTooShort') }
  if ([...spelling].length > MAX_SPELLING_LENGTH)
    return { ok: false, error: translate(language, 'brands.spellingTooLong', { max: MAX_SPELLING_LENGTH }) }

  const same = (text: string) => [...words(text)].join(' ') === spelling
  const has = (item: Brand) => same(item.name) || item.aliases.some(same)
  if (has(brand)) return { ok: false, error: translate(language, 'brands.spellingAlreadyThis', { spelling, brand: brand.name }) }
  const other = brands.find((item) => item.id !== brand.id && has(item))
  if (other) return { ok: false, error: translate(language, 'brands.spellingAlreadyOther', { spelling, brand: other.name }) }
  return { ok: true, spelling }
}
