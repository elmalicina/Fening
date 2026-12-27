import { bs, type MessageKey } from '../i18n/bs.ts'
import { en } from '../i18n/en.ts'

export type Language = 'bs' | 'en'

const MESSAGES: Record<Language, Record<MessageKey, string>> = { bs, en }

export type Values = Record<string, string | number>

export type PluralKey = { [K in MessageKey]: K extends `${infer Base}.one` ? Base : never }[MessageKey]

export function translate(language: Language, key: MessageKey, values: Values = {}): string {
  return MESSAGES[language][key].replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in values ? String(values[name]) : whole,
  )
}

export function pluralForm(language: Language, count: number): 'one' | 'few' | 'other' {
  const lastDigit = count % 10
  const lastTwo = count % 100
  if (language === 'en') return count === 1 ? 'one' : 'other'
  if (lastDigit === 1 && lastTwo !== 11) return 'one'
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'few'
  return 'other'
}

export function translateCount(language: Language, key: PluralKey, count: number): string {
  const formKey = `${key}.${pluralForm(language, count)}` as MessageKey
  return translate(language, formKey, { count })
}

export function formatDate(date: string, language: Language): string {
  const day = new Date(date)
  if (language === 'bs') return `${day.getUTCDate()}. ${day.getUTCMonth() + 1}. ${day.getUTCFullYear()}.`
  return day.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
