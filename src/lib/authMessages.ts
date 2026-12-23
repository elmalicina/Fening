// What the login page says when Supabase refuses a login. A plain function
// (no Supabase import), so it can be tested with npm test.
//
// Supabase answers "invalid_credentials" for a wrong email AND for a wrong
// password on purpose: telling them apart would let anyone find out which
// emails have an account. So the message names both.
import { translate, type Language } from './translate.ts'

export function loginErrorMessage(error: { code?: string; message: string }, language: Language = 'en'): string {
  switch (error.code) {
    case 'invalid_credentials':
      return translate(language, 'auth.wrongCredentials')
    case 'email_not_confirmed':
      return translate(language, 'auth.notConfirmed')
    case 'over_request_rate_limit':
      return translate(language, 'auth.tooManyAttempts')
    default:
      return error.message || translate(language, 'auth.loginFailed')
  }
}
