// Tests for the automatic list names (ticket 11). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nextUnnamedName } from './listNames.ts'

describe('nextUnnamedName', () => {
  it('starts at 1 when there are no lists', () => {
    assert.equal(nextUnnamedName([]), 'Unnamed list 1')
  })

  it('ignores lists the User has renamed', () => {
    assert.equal(nextUnnamedName(['Weekly shopping', 'Party']), 'Unnamed list 1')
  })

  it('uses one more than the highest number', () => {
    assert.equal(nextUnnamedName(['Unnamed list 1', 'Unnamed list 2']), 'Unnamed list 3')
  })

  it('does not fill gaps, so a number is never used twice at once', () => {
    assert.equal(nextUnnamedName(['Unnamed list 1', 'Unnamed list 4']), 'Unnamed list 5')
  })

  it('reads numbers as numbers, not text (10 is more than 9)', () => {
    assert.equal(nextUnnamedName(['Unnamed list 9', 'Unnamed list 10']), 'Unnamed list 11')
  })

  it('does not count names that only look similar', () => {
    assert.equal(nextUnnamedName(['Unnamed list 3 copy', 'My Unnamed list 7']), 'Unnamed list 1')
  })
})
