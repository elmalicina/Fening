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
