// Tests for the name shown for a logged-in account. Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { displayName } from './displayName.ts'

describe('displayName', () => {
  it('prefers the username chosen at sign-up', () => {
    assert.equal(displayName({ email: 'a@b.ba', user_metadata: { username: 'Ajša', full_name: 'Ajša K' } }), 'Ajša')
  })

  it('uses the Google name when there is no username', () => {
    assert.equal(displayName({ email: 'a@b.ba', user_metadata: { full_name: 'Ajša K' } }), 'Ajša K')
  })

  it('falls back to the email', () => {
    assert.equal(displayName({ email: 'a@b.ba', user_metadata: {} }), 'a@b.ba')
    assert.equal(displayName({ email: 'a@b.ba' }), 'a@b.ba')
  })

  it('ignores an empty username and handles a missing email', () => {
    assert.equal(displayName({ email: 'a@b.ba', user_metadata: { username: '  ' } }), 'a@b.ba')
    assert.equal(displayName({}), '')
  })
})
