// Form checks. Each function returns what is wrong (or null / an empty list
// when everything is fine). They are plain functions, so they are easy to
// read, test and reuse on other pages.

export function validateEmail(email: string): string | null {
  const value = email.trim()
  if (!value) return 'Email is required.'
  // something@something.something, with no spaces
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return 'Enter a valid email address, for example name@example.com.'
  return null // null means "no problem"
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
