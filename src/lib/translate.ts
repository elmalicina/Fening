// The pure part of the app's languages: finding a text and putting values
// into it. No browser needed, so it is tested with node:test
// (translate.test.ts). Pages use useT() from language.ts instead.
import { bs, type MessageKey } from '../i18n/bs.ts'
import { en } from '../i18n/en.ts'

export type Language = 'bs' | 'en'

const MESSAGES: Record<Language, Record<MessageKey, string>> = { bs, en }

// Values put into a text: t('home.productCount.one', { count: 1 })
export type Values = Record<string, string | number>

// The base of every plural key: 'home.productCount' for 'home.productCount.one'
export type PluralKey = { [K in MessageKey]: K extends `${infer Base}.one` ? Base : never }[MessageKey]

// Replaces {name} with values.name. A missing value stays as {name}, so the
// mistake is visible on the page instead of silently empty.
export function translate(language: Language, key: MessageKey, values: Values = {}): string {
  return MESSAGES[language][key].replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in values ? String(values[name]) : whole,
  )
}

// Which plural form a number needs.
// Bosnian: 1, 21, 31 proizvod; 2-4, 22-24 proizvoda; 5-20, 25 proizvoda
// (11 to 14 are always "other": 11 proizvoda, 12 proizvoda).
// English: 1 product, everything else products.
export function pluralForm(language: Language, count: number): 'one' | 'few' | 'other' {
  const lastDigit = count % 10
  const lastTwo = count % 100
  if (language === 'en') return count === 1 ? 'one' : 'other'
  if (lastDigit === 1 && lastTwo !== 11) return 'one'
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'few'
  return 'other'
}

// A text with a number in it, in the right plural form
export function translateCount(language: Language, key: PluralKey, count: number): string {
  const formKey = `${key}.${pluralForm(language, count)}` as MessageKey
  return translate(language, formKey, { count })
}

// The locale for dates and numbers: "16. dec 2026." in Bosnian, "16 Dec 2026" in English
export function dateLocale(language: Language): string {
  return language === 'bs' ? 'bs-BA' : 'en-GB'
}
