// Tests for the price warning on the Admin review screen (ticket 14). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { groupByReceipt, priceWarning } from './review.ts'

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

describe('groupByReceipt', () => {
  const line = (id: number, receiptId: number | null) => ({
    id,
    receipt: receiptId === null ? null : { id: receiptId, photoPath: `photo-${receiptId}.jpg` },
  })
  const ids = (groups: ReturnType<typeof groupByReceipt<ReturnType<typeof line>>>) =>
    groups.map((group) => [group.receipt?.id ?? null, group.submissions.map((s) => s.id)])

  it('puts the lines of a receipt together, also when something is in between', () => {
    assert.deepEqual(ids(groupByReceipt([line(1, 10), line(2, null), line(3, 10), line(4, 11)])), [
      [10, [1, 3]],
      [null, [2]],
      [11, [4]],
    ])
  })

  it('keeps every submission without a receipt on its own', () => {
    assert.deepEqual(ids(groupByReceipt([line(1, null), line(2, null)])), [
      [null, [1]],
      [null, [2]],
    ])
  })

  it('gives nothing for an empty queue', () => {
    assert.deepEqual(groupByReceipt([]), [])
  })
})
