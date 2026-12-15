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
