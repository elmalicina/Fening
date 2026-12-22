// Tests for the price list on the Scan page: one price per store, cheapest first. Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { ListingPrice, Store } from './compare.ts'
import { pricesByStore } from './scanPrices.ts'

const stores: Store[] = [
  { id: 'amko', name: 'Amko' },
  { id: 'bingo', name: 'Bingo' },
  { id: 'tropic', name: 'Tropic' },
]
const TODAY = '2026-12-22'

const listing = (storeId: string, price: number, over: Partial<ListingPrice> = {}): ListingPrice => ({
  listingId: Math.round(price * 100),
  storeId,
  productId: 1,
  price,
  regularPrice: null,
  onSale: false,
  saleValidTo: null,
  inStock: true,
  checkedAt: TODAY,
  ...over,
})

describe('pricesByStore', () => {
  it('lists the stores that have a price, cheapest first', () => {
    const result = pricesByStore([listing('amko', 2.5), listing('tropic', 1.89), listing('bingo', 2.1)], stores, TODAY)
    assert.deepEqual(
      result.map((row) => [row.storeName, row.price]),
      [
        ['Tropic', 1.89],
        ['Bingo', 2.1],
        ['Amko', 2.5],
      ],
    )
  })

  it('leaves out a store that has no price for the product', () => {
    const result = pricesByStore([listing('tropic', 1.89)], stores, TODAY)
    assert.deepEqual(
      result.map((row) => row.storeName),
      ['Tropic'],
    )
  })

  it('gives an empty list when no store has a price', () => {
    assert.deepEqual(pricesByStore([], stores, TODAY), [])
  })

  it('uses one price per store: the cheapest of its listings that is in stock', () => {
    const result = pricesByStore(
      [listing('amko', 1.5, { inStock: false }), listing('amko', 2.0), listing('amko', 2.4)],
      stores,
      TODAY,
    )
    assert.deepEqual(
      result.map((row) => row.price),
      [2.0],
    )
  })

  it('shows a price that is out of stock, but after the ones in stock', () => {
    const result = pricesByStore([listing('amko', 1.0, { inStock: false }), listing('tropic', 3.0)], stores, TODAY)
    assert.deepEqual(
      result.map((row) => [row.storeName, row.inStock]),
      [
        ['Tropic', true],
        ['Amko', false],
      ],
    )
  })

  it('uses the regular price when the sale has ended', () => {
    const ended = listing('amko', 1.0, { onSale: true, regularPrice: 2.0, saleValidTo: '2026-12-20' })
    const [row] = pricesByStore([ended], stores, TODAY)
    assert.equal(row.price, 2.0)
    assert.equal(row.onSale, false)
  })

  it('marks a price that was checked more than 7 days ago as possibly outdated', () => {
    const result = pricesByStore(
      [listing('amko', 1.0, { checkedAt: '2026-12-14' }), listing('tropic', 2.0, { checkedAt: '2026-12-15' })],
      stores,
      TODAY,
    )
    assert.deepEqual(
      result.map((row) => [row.storeName, row.outdated]),
      [
        ['Amko', true],
        ['Tropic', false],
      ],
    )
  })
})
