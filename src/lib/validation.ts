// Form checks. Each function returns what is wrong (or null / an empty list
// when everything is fine). They are plain functions, so they are easy to
// read, test and reuse on other pages.
import { checkBarcode } from '../../scrapers/lib/barcode.ts'
import { CATEGORIES } from './categories.ts'

export function validateEmail(email: string): string | null {
  const value = email.trim()
  if (!value) return 'Email is required.'
  // something@something.something, with no spaces
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return 'Enter a valid email address, for example name@example.com.'
  return null // null means "no problem"
}

export const MIN_USERNAME_LENGTH = 3
export const MAX_USERNAME_LENGTH = 30

// The name shown for an account. It does not have to be unique.
export function validateUsername(username: string): string | null {
  const value = username.trim()
  if (!value) return 'Username is required.'
  // [...value] counts real characters, like the other length checks here
  const length = [...value].length
  if (length < MIN_USERNAME_LENGTH)
    return `Username must be at least ${MIN_USERNAME_LENGTH} characters long.`
  if (length > MAX_USERNAME_LENGTH)
    return `Username must be at most ${MAX_USERNAME_LENGTH} characters.`
  // letters (also č, ć, š, ž, đ), numbers, dot, underscore and dash
  if (!/^[\p{L}\p{N}._-]+$/u.test(value))
    return 'Username can only contain letters, numbers, dots, underscores and dashes.'
  return null
}

export function validatePassword(password: string): string[] {
  const problems: string[] = []
  if (password.length < 8)
    problems.push('Password must be at least 8 characters long.')
  if (!/[A-Z]/.test(password))
    problems.push('Password must contain at least one uppercase letter.')
  if (!/[a-z]/.test(password))
    problems.push('Password must contain at least one lowercase letter.')
  if (!/[0-9]/.test(password))
    problems.push('Password must contain at least one number.')
  // a special character is anything that is not a letter, a digit or a space
  if (!/[^A-Za-z0-9\s]/.test(password))
    problems.push(
      'Password must contain at least one special character (for example ! @ # $ % &).',
    )
  if (/\s/.test(password)) problems.push('Password must not contain spaces.')
  return problems
}

// Same limit as the database rule on shopping_lists.name
// (supabase/migrations/20261215120000_create_shopping_lists.sql).
export const MAX_LIST_NAME_LENGTH = 60

export function validateListName(name: string): string | null {
  const value = name.trim()
  if (!value) return 'List name is required.'
  // [...value] splits into real characters, so an emoji counts as 1, like in
  // the database (value.length would count some emoji as 2).
  if ([...value].length > MAX_LIST_NAME_LENGTH)
    return `List name must be at most ${MAX_LIST_NAME_LENGTH} characters.`
  return null
}

export function validateConfirmPassword(
  password: string,
  confirm: string,
): string | null {
  return password === confirm ? null : 'Passwords do not match.'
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

export function validateSubmittedPrice(text: string): string | null {
  if (!text.trim()) return 'Price is required.'
  const price = parsePrice(text)
  if (price === null) return 'Enter the price in KM, for example 1,89.'
  if (price <= 0) return 'Price must be more than 0.'
  if (price >= MAX_SUBMITTED_PRICE) return `Price must be less than ${MAX_SUBMITTED_PRICE} KM.`
  return null
}

// seenOn and today are 'YYYY-MM-DD'. These strings sort like dates, so a
// plain > comparison tells which day is later.
export function validateSeenOn(seenOn: string, today: string): string | null {
  if (!seenOn) return 'Date is required.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(seenOn)) return 'Enter a valid date.'
  if (seenOn > today) return 'The date cannot be in the future.'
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
function validateRequiredText(text: string, label: string, max: number): string | null {
  const value = text.trim()
  if (!value) return `${label} is required.`
  if ([...value].length > max) return `${label} must be at most ${max} characters.`
  return null
}

export function validateProductName(name: string): string | null {
  return validateRequiredText(name, 'Product name', MAX_PRODUCT_NAME_LENGTH)
}

export function validateBrand(brand: string): string | null {
  return validateRequiredText(brand, 'Brand', MAX_BRAND_LENGTH)
}

export function validateCategory(categoryId: string): string | null {
  if (!categoryId) return 'Choose a category.'
  if (!CATEGORIES.some((category) => category.id === categoryId)) return 'Choose a category from the list.'
  return null
}

// Reads a package size the way people type it: "0,5", "0.5" or "500".
// Up to 3 decimals, like the database column (numeric(10, 3)).
export function parseSize(text: string): number | null {
  const value = text.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,3})?$/.test(value)) return null
  return Number(value)
}

export function validateSize(text: string): string | null {
  if (!text.trim()) return 'Package size is required.'
  const size = parseSize(text)
  if (size === null) return 'Enter the size as a number, for example 0,5 or 500.'
  if (size <= 0) return 'Package size must be more than 0.'
  if (size >= MAX_SIZE) return `Package size must be less than ${MAX_SIZE}.`
  return null
}

export function validateUnit(unit: string): string | null {
  if (!unit) return 'Choose a unit.'
  if (!(UNITS as readonly string[]).includes(unit)) return 'Choose a unit from the list.'
  return null
}

// The barcode is optional. When it is typed, it must be a real EAN/GTIN
// barcode: the right length and a correct check digit (the last digit is
// worked out from the others, so a typo is almost always caught).
// The check itself is the scraper's (scrapers/lib/barcode.ts), so the app
// and the scraper accept exactly the same barcodes.
export function validateBarcode(text: string): string | null {
  if (!text.trim()) return null // empty is fine
  const check = checkBarcode(text)
  if (check.valid) return null
  if (check.reason === 'contains non-digits') return 'A barcode has only digits.'
  if (check.reason.startsWith('wrong length')) return 'A barcode has 8, 12, 13 or 14 digits.'
  if (check.reason === 'wrong check digit') return 'This barcode is not valid. Check that every digit is right.'
  if (check.reason.startsWith('store-internal')) {
    return 'This is a store’s own code (for example on weighed food), not a product barcode. Leave it empty.'
  }
  return 'This barcode is not valid.'
}
