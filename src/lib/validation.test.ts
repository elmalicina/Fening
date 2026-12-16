// Tests for the list-name check (ticket 11). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  MAX_LIST_NAME_LENGTH,
  MAX_SUBMITTED_PRICE,
  parsePrice,
  validateListName,
  validateSeenOn,
  validateSubmittedPrice,
} from './validation.ts'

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

// Tests for the price submission checks (ticket 14).
describe('parsePrice', () => {
  it('reads a comma or a dot as the decimal mark', () => {
    assert.equal(parsePrice('1,89'), 1.89)
    assert.equal(parsePrice('1.89'), 1.89)
  })

  it('reads whole numbers and ignores spaces around the price', () => {
    assert.equal(parsePrice(' 2 '), 2)
  })

  it('refuses more than 2 decimals, letters and empty text', () => {
    assert.equal(parsePrice('1.899'), null)
    assert.equal(parsePrice('1,8a'), null)
    assert.equal(parsePrice('KM 2'), null)
    assert.equal(parsePrice(''), null)
  })

  it('refuses negative numbers', () => {
    assert.equal(parsePrice('-1'), null)
  })
})

describe('validateSubmittedPrice', () => {
  it('accepts a normal price', () => {
    assert.equal(validateSubmittedPrice('1,89'), null)
  })

  it('asks for a price when empty', () => {
    assert.equal(validateSubmittedPrice('  '), 'Price is required.')
  })

  it('explains the format when the text is not a price', () => {
    assert.match(validateSubmittedPrice('cheap') ?? '', /for example 1,89/)
  })

  it('refuses 0', () => {
    assert.equal(validateSubmittedPrice('0'), 'Price must be more than 0.')
  })

  it('accepts just under the limit and refuses the limit itself', () => {
    assert.equal(validateSubmittedPrice(String(MAX_SUBMITTED_PRICE - 0.01)), null)
    assert.match(validateSubmittedPrice(String(MAX_SUBMITTED_PRICE)) ?? '', /less than/)
  })
})

describe('validateSeenOn', () => {
  const today = '2026-12-16'

  it('accepts today and earlier days', () => {
    assert.equal(validateSeenOn(today, today), null)
    assert.equal(validateSeenOn('2026-12-01', today), null)
  })

  it('refuses tomorrow', () => {
    assert.equal(validateSeenOn('2026-12-17', today), 'The date cannot be in the future.')
  })

  it('asks for a date when empty', () => {
    assert.equal(validateSeenOn('', today), 'Date is required.')
  })

  it('refuses text that is not a date', () => {
    assert.equal(validateSeenOn('16.12.2026', today), 'Enter a valid date.')
  })
})
