// Tests for ordering search results by how many Stores sell a Product. Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { multiStoreCount, sortProductsByStores, storeCount } from './productOrder.ts'

// a Product sold by the given Stores (a Store can have two Listings of it)
const sold = (name: string, ...stores: string[]) => ({ name, listings: stores.map((store_id) => ({ store_id })) })

describe('storeCount', () => {
  it('counts different Stores, not Listings', () => {
    assert.equal(storeCount(sold('a', 'tropic', 'amko')), 2)
    assert.equal(storeCount(sold('b', 'tropic', 'tropic')), 1)
  })
})

describe('sortProductsByStores', () => {
  it('puts Products sold in more Stores first and keeps the old order otherwise', () => {
    const products = [sold('A one', 'tropic'), sold('B two', 'tropic', 'amko'), sold('C one', 'amko'), sold('D three', 'tropic', 'amko', 'bingo')]
    assert.deepEqual(
      sortProductsByStores(products).map((p) => p.name),
      ['D three', 'B two', 'A one', 'C one'],
    )
  })

  it('does not change the list it is given', () => {
    const products = [sold('A', 'tropic'), sold('B', 'tropic', 'amko')]
    sortProductsByStores(products)
    assert.deepEqual(products.map((p) => p.name), ['A', 'B'])
  })
})

describe('multiStoreCount', () => {
  it('counts the Products sold in two or more Stores', () => {
    assert.equal(multiStoreCount([sold('a', 'tropic'), sold('b', 'tropic', 'amko'), sold('c', 'amko', 'bingo')]), 2)
    assert.equal(multiStoreCount([]), 0)
  })
})
