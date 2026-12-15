// Tests for the price comparison (ticket 09). Run: npm test
// Every test builds a tiny made-up example, so no Supabase is needed.
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  compareStores,
  daysBetween,
  type CompareItem,
  type ListingPrice,
  type Store,
} from './compare.ts'

const TODAY = '2026-12-15'

const tropic: Store = { id: 'tropic', name: 'Tropic' }
const amko: Store = { id: 'amko', name: 'Amko' }
const konzum: Store = { id: 'konzum', name: 'Konzum' }

const milk: CompareItem = { productId: 1, name: 'Milk', quantity: 1 }
const coffee: CompareItem = { productId: 2, name: 'Coffee', quantity: 1 }

// A price with sensible defaults; each test changes only what it is about.
let nextListingId = 1
function price(storeId: string, productId: number, km: number, extra: Partial<ListingPrice> = {}): ListingPrice {
  return {
    listingId: nextListingId++,
    storeId,
    productId,
    price: km,
    regularPrice: null,
    onSale: false,
    saleValidTo: null,
    inStock: true,
    checkedAt: TODAY,
    ...extra,
  }
}

function compare(items: CompareItem[], prices: ListingPrice[], stores = [tropic, amko]) {
  return compareStores({ items, prices, stores, today: TODAY })
}

describe('ranking', () => {
  it('puts complete Stores first, cheapest first, and marks the cheapest', () => {
    const result = compare(
      [milk, coffee],
      [
        price('tropic', 1, 2.0),
        price('tropic', 2, 10.0),
        price('amko', 1, 1.5),
        price('amko', 2, 9.0),
      ],
    )
    assert.deepEqual(
      result.map((b) => [b.store.id, b.total, b.cheapest]),
      [
        ['amko', 10.5, true],
        ['tropic', 12.0, false],
      ],
    )
  })

  it('puts an incomplete Store after a complete one, even when it is cheaper', () => {
    const result = compare(
      [milk, coffee],
      [price('tropic', 1, 2.0), price('tropic', 2, 10.0), price('amko', 1, 1.0)],
    )
    assert.deepEqual(
      result.map((b) => [b.store.id, b.complete, b.cheapest]),
      [
        ['tropic', true, true],
        ['amko', false, false],
      ],
    )
  })

  it('ranks incomplete Stores by fewest missing items, then by total', () => {
    const result = compare(
      [milk, coffee],
      [price('amko', 1, 5.0), price('tropic', 1, 9.0), price('tropic', 2, 1.0)],
      [konzum, amko, tropic],
    )
    // Tropic is complete; Amko misses 1 item; Konzum (no prices) misses 2
    assert.deepEqual(
      result.map((b) => [b.store.id, b.missing.length]),
      [
        ['tropic', 0],
        ['amko', 1],
        ['konzum', 2],
      ],
    )
  })

  it('marks no Store as cheapest when none is complete', () => {
    const result = compare([milk, coffee], [price('tropic', 1, 2.0), price('amko', 2, 3.0)])
    assert.equal(
      result.some((b) => b.cheapest),
      false,
    )
  })

  it('marks every Store with the same lowest total as cheapest', () => {
    const result = compare([milk], [price('tropic', 1, 2.0), price('amko', 1, 2.0)])
    assert.deepEqual(
      result.map((b) => b.cheapest),
      [true, true],
    )
  })
})

describe('missing items', () => {
  it('never counts a missing price as 0 and lists the item as missing', () => {
    const [, amkoResult] = compare(
      [milk, coffee],
      [price('tropic', 1, 2.0), price('tropic', 2, 10.0), price('amko', 1, 1.5)],
    )
    assert.equal(amkoResult.store.id, 'amko')
    assert.equal(amkoResult.total, 1.5)
    assert.equal(amkoResult.complete, false)
    assert.deepEqual(amkoResult.missing, [coffee])
    assert.equal(
      amkoResult.lines.some((line) => line.productId === coffee.productId),
      false,
    )
  })

  it('never uses a different Product instead of the selected one', () => {
    // Amko sells Product 3 (another coffee), but not the selected Product 2
    const [amkoResult] = compare([coffee], [price('amko', 3, 1.0)], [amko])
    assert.deepEqual(amkoResult.missing, [coffee])
    assert.equal(amkoResult.lines.length, 0)
  })

  it('shows a Store without any prices as missing everything', () => {
    const [konzumResult] = compare([milk, coffee], [], [konzum])
    assert.equal(konzumResult.missing.length, 2)
    assert.equal(konzumResult.total, 0)
    assert.equal(konzumResult.verifiedAt, null)
  })
})

describe('quantities and subtotals', () => {
  it('multiplies the unit price by the quantity', () => {
    const [result] = compare([{ ...milk, quantity: 3 }], [price('tropic', 1, 1.1)], [tropic])
    assert.equal(result.lines[0].unitPrice, 1.1)
    assert.equal(result.lines[0].subtotal, 3.3) // not 3.3000000000000003
    assert.equal(result.total, 3.3)
  })

  it('adds up subtotals without rounding errors', () => {
    const [result] = compare([milk, coffee], [price('tropic', 1, 0.1), price('tropic', 2, 0.2)], [tropic])
    assert.equal(result.total, 0.3) // not 0.30000000000000004
  })
})

describe('sales', () => {
  it('uses an active sale price', () => {
    const [result] = compare(
      [milk],
      [price('tropic', 1, 1.5, { onSale: true, regularPrice: 2.0, saleValidTo: '2026-12-20' })],
      [tropic],
    )
    assert.equal(result.lines[0].unitPrice, 1.5)
    assert.equal(result.lines[0].onSale, true)
  })

  it('uses the sale price on the last day of the sale', () => {
    const [result] = compare(
      [milk],
      [price('tropic', 1, 1.5, { onSale: true, regularPrice: 2.0, saleValidTo: TODAY })],
      [tropic],
    )
    assert.equal(result.lines[0].unitPrice, 1.5)
  })

  it('uses the regular price after the sale has ended', () => {
    const [result] = compare(
      [milk],
      [price('tropic', 1, 1.5, { onSale: true, regularPrice: 2.0, saleValidTo: '2026-12-14' })],
      [tropic],
    )
    assert.equal(result.lines[0].unitPrice, 2.0)
    assert.equal(result.lines[0].onSale, false)
  })

  it('uses the sale price when the Store shows no end date', () => {
    const [result] = compare(
      [milk],
      [price('tropic', 1, 1.5, { onSale: true, regularPrice: 2.0 })],
      [tropic],
    )
    assert.equal(result.lines[0].unitPrice, 1.5)
  })
})

describe('the outdated limit', () => {
  it('keeps a price exactly 7 days old as up to date', () => {
    const [result] = compare([milk], [price('tropic', 1, 2.0, { checkedAt: '2026-12-08' })], [tropic])
    assert.equal(result.lines[0].ageDays, 7)
    assert.equal(result.lines[0].outdated, false)
  })

  it('marks a price 8 days old as may be outdated', () => {
    const [result] = compare([milk], [price('tropic', 1, 2.0, { checkedAt: '2026-12-07' })], [tropic])
    assert.equal(result.lines[0].ageDays, 8)
    assert.equal(result.lines[0].outdated, true)
  })

  it('uses another limit when one is given', () => {
    const [result] = compareStores({
      items: [milk],
      prices: [price('tropic', 1, 2.0, { checkedAt: '2026-12-13' })],
      stores: [tropic],
      today: TODAY,
      outdatedAfterDays: 1,
    })
    assert.equal(result.lines[0].outdated, true)
  })

  it('counts days across a month end', () => {
    assert.equal(daysBetween('2026-11-28', '2026-12-03'), 5)
  })
})

describe('the Store verification date', () => {
  it('is the oldest checked date in the breakdown', () => {
    const [result] = compare(
      [milk, coffee],
      [
        price('tropic', 1, 2.0, { checkedAt: '2026-12-14' }),
        price('tropic', 2, 9.0, { checkedAt: '2026-12-11' }),
      ],
      [tropic],
    )
    assert.equal(result.verifiedAt, '2026-12-11')
  })
})

describe('two Listings of the same Product in one Store', () => {
  it('uses the cheaper one', () => {
    const [result] = compare([milk], [price('tropic', 1, 1.22), price('tropic', 1, 1.12)], [tropic])
    assert.equal(result.lines[0].unitPrice, 1.12)
  })

  it('prefers one that is in stock, even if it costs more', () => {
    const [result] = compare(
      [milk],
      [price('tropic', 1, 1.12, { inStock: false }), price('tropic', 1, 1.22)],
      [tropic],
    )
    assert.equal(result.lines[0].unitPrice, 1.22)
    assert.equal(result.lines[0].inStock, true)
  })
})

describe('out of stock online', () => {
  it('still counts the price, labelled as out of stock', () => {
    const [result] = compare([milk], [price('tropic', 1, 2.0, { inStock: false })], [tropic])
    assert.equal(result.complete, true)
    assert.equal(result.total, 2.0)
    assert.equal(result.lines[0].inStock, false)
  })
})

describe('list size', () => {
  it('compares a single item (Compare this product)', () => {
    const result = compare([milk], [price('tropic', 1, 2.0), price('amko', 1, 1.8)])
    assert.deepEqual(
      result.map((b) => [b.store.id, b.total, b.cheapest]),
      [
        ['amko', 1.8, true],
        ['tropic', 2.0, false],
      ],
    )
  })

  it('returns nothing for an empty list', () => {
    assert.deepEqual(compare([], [price('tropic', 1, 2.0)]), [])
  })
})
