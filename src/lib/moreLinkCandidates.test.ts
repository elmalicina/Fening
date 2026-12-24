// Tests for the Admin's "search another Product" results (link a new Product). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { moreLinkCandidates } from './moreLinkCandidates.ts'

const item = (id: number) => ({ id })

describe('moreLinkCandidates', () => {
  it('leaves out Products that are already shown as suggestions', () => {
    const result = moreLinkCandidates([item(1), item(2), item(3)], [item(2)], 8)
    assert.deepEqual(result.products, [item(1), item(3)])
    assert.equal(result.hasMore, false)
  })

  it('shows at most the limit, and says there are more', () => {
    const found = [1, 2, 3, 4, 5].map(item)
    const result = moreLinkCandidates(found, [], 3)
    assert.deepEqual(result.products, [item(1), item(2), item(3)])
    assert.equal(result.hasMore, true)
  })

  it('says there are no more when the results fit exactly', () => {
    const result = moreLinkCandidates([item(1), item(2)], [], 2)
    assert.equal(result.products.length, 2)
    assert.equal(result.hasMore, false)
  })

  it('counts only Products not already shown when it checks the limit', () => {
    const found = [1, 2, 3].map(item)
    const result = moreLinkCandidates(found, [item(1), item(2)], 1)
    assert.deepEqual(result.products, [item(3)])
    assert.equal(result.hasMore, false)
  })

  it('gives an empty list when everything found is already shown', () => {
    const result = moreLinkCandidates([item(1)], [item(1)], 8)
    assert.deepEqual(result.products, [])
    assert.equal(result.hasMore, false)
  })
})
