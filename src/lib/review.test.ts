// Tests for the price warning on the Admin review screen (ticket 14). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { priceWarning } from './review.ts'

describe('priceWarning', () => {
  it('gives no warning when there is nothing to compare with', () => {
    assert.equal(priceWarning(1.89, []), null)
  })

  it('gives no warning for a price close to the others', () => {
    assert.equal(priceWarning(1.89, [1.99, 2.1]), null)
  })

  it('warns about a typo with the decimal mark in the wrong place', () => {
    assert.equal(priceWarning(18.9, [1.99, 2.1]), 'much-higher')
  })

  it('warns about a price far below the cheapest other one', () => {
    assert.equal(priceWarning(0.19, [1.99, 2.1]), 'much-lower')
  })

  it('accepts exactly half of the cheapest and exactly double the most expensive', () => {
    assert.equal(priceWarning(1.0, [2.0, 3.0]), null)
    assert.equal(priceWarning(6.0, [2.0, 3.0]), null)
  })

  it('warns just past those limits', () => {
    assert.equal(priceWarning(0.99, [2.0, 3.0]), 'much-lower')
    assert.equal(priceWarning(6.01, [2.0, 3.0]), 'much-higher')
  })
})
