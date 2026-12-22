// Tests for the messages shown when logging in fails. Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { loginErrorMessage } from './authMessages.ts'

describe('loginErrorMessage', () => {
  it('says the email or the password is wrong, in plain words', () => {
    assert.equal(
      loginErrorMessage({ code: 'invalid_credentials', message: 'Invalid login credentials' }),
      'The email or the password is wrong. Check both and try again.',
    )
  })

  it('tells a person whose email is not confirmed to open the link first', () => {
    assert.equal(
      loginErrorMessage({ code: 'email_not_confirmed', message: 'Email not confirmed' }),
      'Your email is not confirmed yet. Open the link we sent you, then log in.',
    )
  })

  it('tells people to wait after too many attempts', () => {
    assert.equal(
      loginErrorMessage({ code: 'over_request_rate_limit', message: 'rate limit' }),
      'Too many attempts. Wait a few minutes and try again.',
    )
  })

  it('shows Supabase\'s own text for anything else, and a fallback without one', () => {
    assert.equal(loginErrorMessage({ code: 'something_else', message: 'Something odd' }), 'Something odd')
    assert.equal(loginErrorMessage({ message: '' }), 'Couldn’t log in. Try again.')
  })
})
