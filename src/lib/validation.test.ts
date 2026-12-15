// Tests for the list-name check (ticket 11). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { MAX_LIST_NAME_LENGTH, validateListName } from './validation.ts'

describe('validateListName', () => {
  it('accepts a normal name', () => {
    assert.equal(validateListName('Weekly shopping'), null)
  })

  it('refuses an empty name', () => {
    assert.equal(validateListName(''), 'List name is required.')
  })

  it('refuses a name of only spaces', () => {
    assert.equal(validateListName('   '), 'List name is required.')
  })

  it('accepts exactly the maximum length', () => {
    assert.equal(validateListName('a'.repeat(MAX_LIST_NAME_LENGTH)), null)
  })

  it('refuses one character over the maximum', () => {
    assert.match(validateListName('a'.repeat(MAX_LIST_NAME_LENGTH + 1)) ?? '', /at most 60/)
  })

  it('does not count spaces around the name', () => {
    assert.equal(validateListName(`  ${'a'.repeat(MAX_LIST_NAME_LENGTH)}  `), null)
  })

  it('counts an emoji as one character, like the database', () => {
    // '🛒' is 2 in JavaScript's .length but 1 character in Postgres
    assert.equal(validateListName('🛒'.repeat(MAX_LIST_NAME_LENGTH)), null)
  })

  it('accepts letters with diacritics', () => {
    assert.equal(validateListName('Kupovina za vikend – čćšžđ'), null)
  })
})
