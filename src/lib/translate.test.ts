import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { bs } from '../i18n/bs.ts'
import { en } from '../i18n/en.ts'
import { formatDate, pluralForm, translate, translateCount } from './translate.ts'

describe('translate', () => {
  it('gives the text in the chosen language', () => {
    assert.equal(translate('bs', 'nav.home'), 'Početna')
    assert.equal(translate('en', 'nav.home'), 'Home')
  })

  it('puts values into the text', () => {
    assert.equal(translate('bs', 'home.productCount.other', { count: 7 }), '7 proizvoda')
  })

  it('leaves a missing value visible instead of empty', () => {
    assert.equal(translate('en', 'home.productCount.other'), '{count} products')
  })
})

describe('pluralForm', () => {
  it('follows the Bosnian rules', () => {
    const forms = [1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111].map((n) => pluralForm('bs', n))
    assert.deepEqual(forms, ['one', 'few', 'few', 'other', 'other', 'other', 'other', 'one', 'few', 'other', 'one', 'other'])
  })

  it('has only one and other in English', () => {
    assert.deepEqual(
      [0, 1, 2, 21].map((n) => pluralForm('en', n)),
      ['other', 'one', 'other', 'other'],
    )
  })
})

describe('translateCount', () => {
  it('picks the right word for the number', () => {
    assert.equal(translateCount('bs', 'home.productCount', 1), '1 proizvod')
    assert.equal(translateCount('bs', 'home.productCount', 3), '3 proizvoda')
    assert.equal(translateCount('bs', 'home.productCount', 21), '21 proizvod')
    assert.equal(translateCount('en', 'home.productCount', 1), '1 product')
    assert.equal(translateCount('en', 'home.productCount', 3), '3 products')
  })
})

describe('formatDate', () => {
  it('writes Bosnian dates with numbers', () => {
    assert.equal(formatDate('2026-12-24', 'bs'), '24. 12. 2026.')
    assert.equal(formatDate('2026-03-05', 'bs'), '5. 3. 2026.')
  })

  it('writes English dates with the month name', () => {
    assert.equal(formatDate('2026-12-24', 'en'), '24 Dec 2026')
  })

  it('uses the UTC day of a full timestamp', () => {
    assert.equal(formatDate('2026-12-24T23:30:00+00:00', 'bs'), '24. 12. 2026.')
  })
})

describe('the dictionaries', () => {
  it('have no empty texts', () => {
    for (const [key, text] of [...Object.entries(bs), ...Object.entries(en)]) {
      assert.ok(text.trim(), `empty text for ${key}`)
    }
  })

  it('use the same {values} in both languages', () => {
    const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
    for (const key of Object.keys(bs) as (keyof typeof bs)[]) {
      assert.deepEqual(names(en[key]), names(bs[key]), `different values in ${key}`)
    }
  })
})
