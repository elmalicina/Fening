import { ATTRIBUTE_VALUES_EN } from '../i18n/attributes.ts'
import { categoryName } from './categories.ts'
import type { Language } from './translate.ts'

export function groupTitle(variantKey: string, language: Language = 'bs'): string {
  const [categoryId, ...attributes] = variantKey.split('|')
  const values = attributes
    .map((attribute) => {
      const [name, value] = attribute.split('=')
      if (value === 'da') return name
      if (value === 'ne') return ''
      return value
    })
    .filter((value) => value && !value.includes('nepoznato') && value !== 'obično')
    .map((value) => (language === 'en' ? (ATTRIBUTE_VALUES_EN[value] ?? value) : value))
  const category = categoryName(categoryId, language)
  const firstWord = category.split(' ')[0].toLowerCase()
  const kept = values.filter((value) => value.toLowerCase() !== firstWord)
  return [category, kept.join(' · ')].filter(Boolean).join(' ')
}
