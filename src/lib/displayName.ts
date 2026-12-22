// The name shown for a logged-in account: the username chosen at sign-up, else
// the name Google gave, else the email. A plain function (no Supabase) so it
// can be tested with npm test.
export function displayName(user: { email?: string; user_metadata?: Record<string, unknown> }): string {
  for (const key of ['username', 'full_name']) {
    const value = user.user_metadata?.[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return user.email ?? ''
}
