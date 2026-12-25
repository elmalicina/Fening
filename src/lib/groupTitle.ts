// The readable name of a comparison group ("Cheese hard and semi-hard"), made from the
// variant_key the scraper writes. Plain functions only, no Supabase, so it can be tested
// (groupTitle.test.ts). products.ts exports it again for the pages that import it from there.
import { ATTRIBUTE_VALUES_EN } from '../i18n/attributes.ts'
import { categoryName } from './categories.ts'
import type { Language } from './translate.ts'

// A readable name made from the comparison group, e.g. "Mlijeko 3.2% · svježe".
// Unknown values and the ordinary "obično" are left out, and so is a value that only repeats the
// first word of the category. Every other value is kept, so that two groups do not get the same name.
// In English, the category and the attribute values are translated
// ("Flour wheat T-500"); the Product names themselves never are.
export function groupTitle(variantKey: string, language: Language = 'bs'): string {
  const [categoryId, ...attributes] = variantKey.split('|')
  const values = attributes
    .map((attribute) => {
      const [name, value] = attribute.split('=')
      // yes/no attributes ("integralna=da"): show the name for yes, nothing for no
      if (value === 'da') return name
      if (value === 'ne') return ''
      return value
    })
    .filter((value) => value && !value.includes('nepoznato') && value !== 'obično')
    .map((value) => (language === 'en' ? (ATTRIBUTE_VALUES_EN[value] ?? value) : value))
  const category = categoryName(categoryId, language)
  // "Bombone i žvake bombone" says the category twice: a value that is the first word of the
  // category name is left out.
  const firstWord = category.split(' ')[0].toLowerCase()
  const kept = values.filter((value) => value.toLowerCase() !== firstWord)
  return [category, kept.join(' · ')].filter(Boolean).join(' ')
}
