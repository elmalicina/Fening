// Tests for ranking likely existing Products (ticket 15). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { rankLikelyProducts, words, type CandidateProduct } from './likelyProducts.ts'

const product = (id: number, name: string, brand: string | null, size_label: string | null, barcode: string | null = null): CandidateProduct => ({
  id,
  name,
  brand,
  size_label,
  barcode,
})

const submitted = { name: 'Trajno mlijeko 2,8%', brand: 'Meggle', sizeLabel: '1 l', barcode: null }

describe('words', () => {
  it('folds diacritics and case, and treats 2,8 like 2.8', () => {
    assert.deepEqual([...words('Čokoladno MLIJEKO 2,8%')], ['cokoladno', 'mlijeko', '2.8'])
  })

  it('leaves out one-letter words', () => {
    assert.deepEqual([...words('Kruh s maslacem')], ['kruh', 'maslacem'])
  })
})

describe('rankLikelyProducts', () => {
  it('puts the Product with the same barcode first, even with no shared word', () => {
    const products = [product(1, 'Meggle mlijeko 2.8%', 'Meggle', '1 l'), product(2, 'Something else', null, null, '4006381333931')]
    const ranked = rankLikelyProducts({ ...submitted, barcode: '4006381333931' }, products)
    assert.deepEqual(
      ranked.map((p) => p.id),
      [2, 1],
    )
  })

  it('ranks by shared words, and the same size counts extra', () => {
    const products = [
      product(1, 'Mlijeko trajno 2.8%', 'Meggle', '0.5 l'), // meggle, mlijeko, trajno, 2.8 = 4
      product(2, 'Mlijeko trajno 2.8%', 'Meggle', '1 l'), // the same 4 + size = 5
      product(3, 'Jogurt', 'Meggle', '1 l'), // meggle + size = 2
    ]
    assert.deepEqual(
      rankLikelyProducts(submitted, products).map((p) => p.id),
      [2, 1, 3],
    )
  })

  it('leaves out Products with no shared word, even with the same size', () => {
    assert.deepEqual(rankLikelyProducts(submitted, [product(1, 'Voda', 'Jana', '1 l')]), [])
  })

  it('returns at most the limit, older Products first on a tie', () => {
    const products = [3, 1, 2].map((id) => product(id, 'Mlijeko', null, null))
    assert.deepEqual(
      rankLikelyProducts(submitted, products, 2).map((p) => p.id),
      [1, 2],
    )
  })
})
