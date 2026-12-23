// Form checks. Each function returns what is wrong (or null / an empty list
// when everything is fine). They are plain functions, so they are easy to
// read, test and reuse on other pages.
//
// Messages are in the app's language: each check takes the language as its
// last argument (English when it is left out, which the tests use). The texts
// are in src/i18n, under validation.*.
import { checkBarcode } from '../../scrapers/lib/barcode.ts'
import { CATEGORIES } from './categories.ts'
import { translate, type Language } from './translate.ts'

export function validateEmail(email: string, language: Language = 'en'): string | null {
  const value = email.trim()
  if (!value) return translate(language, 'validation.emailRequired')
  // something@something.something, with no spaces
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return translate(language, 'validation.emailInvalid')
  return null // null means "no problem"
}

export const MIN_USERNAME_LENGTH = 3
export const MAX_USERNAME_LENGTH = 30

// The name shown for an account. It does not have to be unique.
export function validateUsername(username: string, language: Language = 'en'): string | null {
  const value = username.trim()
  if (!value) return translate(language, 'validation.usernameRequired')
  // [...value] counts real characters, like the other length checks here
  const length = [...value].length
  if (length < MIN_USERNAME_LENGTH)
    return translate(language, 'validation.usernameTooShort', { min: MIN_USERNAME_LENGTH })
  if (length > MAX_USERNAME_LENGTH)
    return translate(language, 'validation.usernameTooLong', { max: MAX_USERNAME_LENGTH })
  // letters (also č, ć, š, ž, đ), numbers, dot, underscore and dash
  if (!/^[\p{L}\p{N}._-]+$/u.test(value))
    return translate(language, 'validation.usernameChars')
  return null
}

export function validatePassword(password: string, language: Language = 'en'): string[] {
  const problems: string[] = []
  if (password.length < 8)
    problems.push(translate(language, 'validation.passwordLength'))
  if (!/[A-Z]/.test(password))
    problems.push(translate(language, 'validation.passwordUpper'))
  if (!/[a-z]/.test(password))
    problems.push(translate(language, 'validation.passwordLower'))
  if (!/[0-9]/.test(password))
    problems.push(translate(language, 'validation.passwordNumber'))
  // a special character is anything that is not a letter, a digit or a space
  if (!/[^A-Za-z0-9\s]/.test(password))
    problems.push(translate(language, 'validation.passwordSpecial'))
  if (/\s/.test(password)) problems.push(translate(language, 'validation.passwordSpaces'))
  return problems
}

// Same limit as the database rule on shopping_lists.name
// (supabase/migrations/20261215120000_create_shopping_lists.sql).
export const MAX_LIST_NAME_LENGTH = 60

export function validateListName(name: string, language: Language = 'en'): string | null {
  const value = name.trim()
  if (!value) return translate(language, 'validation.listNameRequired')
  // [...value] splits into real characters, so an emoji counts as 1, like in
  // the database (value.length would count some emoji as 2).
  if ([...value].length > MAX_LIST_NAME_LENGTH)
    return translate(language, 'validation.listNameTooLong', { max: MAX_LIST_NAME_LENGTH })
  return null
}

export function validateConfirmPassword(
  password: string,
  confirm: string,
  language: Language = 'en',
): string | null {
  return password === confirm ? null : translate(language, 'validation.passwordsDiffer')
}

// ---- Price submissions (ticket 14) ----------------------------------------

// Same limit as the database rule on price_submissions.price
// (supabase/migrations/20261216182959_create_price_submissions.sql).
export const MAX_SUBMITTED_PRICE = 10000

// Reads a price the way people type it: "1,89", "1.89" or "2" (KM).
// Returns null when it is not a price with at most 2 decimals.
export function parsePrice(text: string): number | null {
  const value = text.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null
  return Number(value)
}

export function validateSubmittedPrice(text: string, language: Language = 'en'): string | null {
  if (!text.trim()) return translate(language, 'validation.priceRequired')
  const price = parsePrice(text)
  if (price === null) return translate(language, 'validation.priceInvalid')
  if (price <= 0) return translate(language, 'validation.priceZero')
  if (price >= MAX_SUBMITTED_PRICE) return translate(language, 'validation.priceTooHigh', { max: MAX_SUBMITTED_PRICE })
  return null
}

// seenOn and today are 'YYYY-MM-DD'. These strings sort like dates, so a
// plain > comparison tells which day is later.
export function validateSeenOn(seenOn: string, today: string, language: Language = 'en'): string | null {
  if (!seenOn) return translate(language, 'validation.dateRequired')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(seenOn)) return translate(language, 'validation.dateInvalid')
  if (seenOn > today) return translate(language, 'validation.dateFuture')
  return null
}

// ---- New Product submissions (ticket 15) -----------------------------------
// The limits are the same as the database rules on price_submissions
// (supabase/migrations/20261218160000_new_product_submissions.sql).

export const MAX_PRODUCT_NAME_LENGTH = 120
export const MAX_BRAND_LENGTH = 60
export const MAX_SIZE = 100000
export const UNITS = ['g', 'kg', 'ml', 'l', 'kom'] as const // kom = pieces
export type Unit = (typeof UNITS)[number] // 'g' | 'kg' | 'ml' | 'l' | 'kom'

// Required text with a maximum length. [...value] counts real characters,
// like the database (see validateListName).
function validateRequiredText(
  text: string,
  max: number,
  messages: { required: string; tooLong: string },
): string | null {
  const value = text.trim()
  if (!value) return messages.required
  if ([...value].length > max) return messages.tooLong
  return null
}

export function validateProductName(name: string, language: Language = 'en'): string | null {
  return validateRequiredText(name, MAX_PRODUCT_NAME_LENGTH, {
    required: translate(language, 'validation.productNameRequired'),
    tooLong: translate(language, 'validation.productNameTooLong', { max: MAX_PRODUCT_NAME_LENGTH }),
  })
}

export function validateBrand(brand: string, language: Language = 'en'): string | null {
  return validateRequiredText(brand, MAX_BRAND_LENGTH, {
    required: translate(language, 'validation.brandRequired'),
    tooLong: translate(language, 'validation.brandTooLong', { max: MAX_BRAND_LENGTH }),
  })
}

export function validateCategory(categoryId: string, language: Language = 'en'): string | null {
  if (!categoryId) return translate(language, 'validation.categoryRequired')
  if (!CATEGORIES.some((category) => category.id === categoryId)) return translate(language, 'validation.categoryInvalid')
  return null
}

// Reads a package size the way people type it: "0,5", "0.5" or "500".
// Up to 3 decimals, like the database column (numeric(10, 3)).
export function parseSize(text: string): number | null {
  const value = text.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,3})?$/.test(value)) return null
  return Number(value)
}

export function validateSize(text: string, language: Language = 'en'): string | null {
  if (!text.trim()) return translate(language, 'validation.sizeRequired')
  const size = parseSize(text)
  if (size === null) return translate(language, 'validation.sizeInvalid')
  if (size <= 0) return translate(language, 'validation.sizeZero')
  if (size >= MAX_SIZE) return translate(language, 'validation.sizeTooBig', { max: MAX_SIZE })
  return null
}

export function validateUnit(unit: string, language: Language = 'en'): string | null {
  if (!unit) return translate(language, 'validation.unitRequired')
  if (!(UNITS as readonly string[]).includes(unit)) return translate(language, 'validation.unitInvalid')
  return null
}

// The barcode is optional. When it is typed, it must be a real EAN/GTIN
// barcode: the right length and a correct check digit (the last digit is
// worked out from the others, so a typo is almost always caught).
// The check itself is the scraper's (scrapers/lib/barcode.ts), so the app
// and the scraper accept exactly the same barcodes.
export function validateBarcode(text: string, language: Language = 'en'): string | null {
  if (!text.trim()) return null // empty is fine
  const check = checkBarcode(text)
  if (check.valid) return null
  if (check.reason === 'contains non-digits') return translate(language, 'validation.barcodeDigits')
  if (check.reason.startsWith('wrong length')) return translate(language, 'validation.barcodeLength')
  if (check.reason === 'wrong check digit') return translate(language, 'validation.barcodeCheckDigit')
  if (check.reason.startsWith('store-internal')) {
    return translate(language, 'validation.barcodeStoreCode')
  }
  return translate(language, 'validation.barcodeInvalid')
}
