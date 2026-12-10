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

export function validateConfirmPassword(
  password: string,
  confirm: string,
): string | null {
  return password === confirm ? null : 'Passwords do not match.'
}
