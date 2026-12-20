// Tests for the size of a shrunk receipt photo (ticket 17). Run: npm test
// The shrinking itself (receiptPhoto.ts) needs a browser, so it is tested by hand.
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fitWithin } from './photoSize.ts'

describe('fitWithin', () => {
  it('makes the longest side the maximum and keeps the proportions', () => {
    assert.deepEqual(fitWithin(3000, 4000, 1500), { width: 1125, height: 1500 })
    assert.deepEqual(fitWithin(4000, 3000, 1500), { width: 1500, height: 1125 })
  })

  it('does not make a small photo bigger', () => {
    assert.deepEqual(fitWithin(800, 600, 1500), { width: 800, height: 600 })
  })

  it('never makes a side 0 pixels', () => {
    assert.deepEqual(fitWithin(10000, 1, 1500), { width: 1500, height: 1 })
  })
})
