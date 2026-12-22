// What the login page says when Supabase refuses a login. A plain function
// (no Supabase import), so it can be tested with npm test.
//
// Supabase answers "invalid_credentials" for a wrong email AND for a wrong
// password on purpose: telling them apart would let anyone find out which
// emails have an account. So the message names both.
export function loginErrorMessage(error: { code?: string; message: string }): string {
  switch (error.code) {
    case 'invalid_credentials':
      return 'The email or the password is wrong. Check both and try again.'
    case 'email_not_confirmed':
      return 'Your email is not confirmed yet. Open the link we sent you, then log in.'
    case 'over_request_rate_limit':
      return 'Too many attempts. Wait a few minutes and try again.'
    default:
      return error.message || 'Couldn’t log in. Try again.'
  }
}
