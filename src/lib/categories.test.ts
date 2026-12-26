// Tests for the two-level category tree (search page, forms). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  CATEGORIES,
  MAIN_CATEGORIES,
  categoryName,
  findSubcategory,
  mainCategoryOf,
  subcategoryOfCategory,
  subcategoryOfOstaloType,
} from './categories.ts'
import { OSTALO_TYPES } from './ostaloTypes.ts'

const subs = MAIN_CATEGORIES.flatMap((main) => main.subcategories)

describe('subcategories shown as one list', () => {
  it('shows the Products of every subcategory as one list, without comparison groups', () => {
    for (const sub of subs.filter((item) => item.id !== 'razno')) assert.equal(sub.flatList, true, sub.id)
  })

  it('names some of the ones that used to have groups', () => {
    for (const id of ['mlijeko', 'jogurt', 'jaja', 'hljeb', 'kafa', 'sir', 'cokolada', 'bombone']) {
      assert.equal(findSubcategory(id)?.flatList, true, id)
    }
  })

  it('keeps the groups of "Razno", which are the types of everything the word rules cannot place', () => {
    assert.equal(findSubcategory('razno')?.flatList, false)
  })
})

describe('category tree', () => {
  it('has no subcategory id twice, and no category id twice', () => {
    assert.equal(new Set(subs.map((sub) => sub.id)).size, subs.length)
    assert.equal(new Set(MAIN_CATEGORIES.map((main) => main.id)).size, MAIN_CATEGORIES.length)
    assert.equal(new Set(subs.map((sub) => sub.category)).size, subs.length)
  })

  it('has every type inside "Ostalo" exactly once, so no old product is unreachable', () => {
    for (const type of OSTALO_TYPES) {
      assert.equal(subs.filter((sub) => sub.legacyTypes.includes(type)).length, 1, type)
    }
    for (const sub of subs) {
      for (const type of sub.legacyTypes) assert.ok(OSTALO_TYPES.includes(type), `${sub.id}: ${type}`)
    }
  })

  it('has the standard supermarket subcategories, also those without products yet', () => {
    assert.equal(mainCategoryOf('sir')?.id, 'mlijecni')
    assert.equal(mainCategoryOf('kajmak')?.id, 'mlijecni')
    assert.equal(mainCategoryOf('jaja')?.id, 'jaja') // eggs are a main category of their own
    assert.equal(findSubcategory('jaja')?.name, 'Jaja')
    assert.equal(mainCategoryOf('povrce')?.id, 'vocepovrce')
  })

  it('lists every saved category id once, and names them', () => {
    assert.equal(CATEGORIES.length, subs.length)
    assert.ok(CATEGORIES.some((category) => category.id === 'ostalo'))
    assert.equal(categoryName('sir'), 'Sir')
    assert.equal(categoryName('ostalo'), 'Ostalo')
  })

  it('finds a subcategory, and the subcategory of an old link', () => {
    assert.equal(findSubcategory('sirce')?.legacyTypes[0], 'Ocat')
    assert.equal(subcategoryOfCategory('riza')?.id, 'riza')
    assert.equal(subcategoryOfCategory('ostalo'), undefined)
    assert.equal(findSubcategory('nope'), undefined)
  })
})

describe('subcategoryOfOstaloType', () => {
  it('finds the subcategory an "Ostalo" type belongs to, so its products join the same group as Users\' products', () => {
    assert.equal(subcategoryOfOstaloType('Čokolada')?.category, 'cokolada')
    assert.equal(subcategoryOfOstaloType('Dodaci za kafu')?.category, 'kafa')
    assert.equal(subcategoryOfOstaloType('Neprehrambeni proizvodi')?.category, 'kucanstvo')
  })

  it('has none for "Razno", which really stays in Ostalo', () => {
    assert.equal(subcategoryOfOstaloType('Razno'), undefined)
  })

  it('has one for every type except "Razno"', () => {
    for (const type of OSTALO_TYPES.filter((item) => item !== 'Razno')) {
      assert.ok(subcategoryOfOstaloType(type), type)
    }
  })
})

describe('English category names', () => {
  it('every main category and subcategory has one', () => {
    for (const main of MAIN_CATEGORIES) {
      assert.ok(main.nameEn.trim(), `no English name for ${main.id}`)
      for (const sub of main.subcategories) assert.ok(sub.nameEn.trim(), `no English name for ${sub.id}`)
    }
  })

  it('are really English, not the Bosnian word again', () => {
    for (const main of MAIN_CATEGORIES) {
      assert.notEqual(main.nameEn, main.name, `${main.id} is not translated`)
      for (const sub of main.subcategories) assert.notEqual(sub.nameEn, sub.name, `${sub.id} is not translated`)
    }
  })

  it('categoryName follows the language, Bosnian by default', () => {
    assert.equal(categoryName('mlijeko'), 'Mlijeko')
    assert.equal(categoryName('mlijeko', 'en'), 'Milk')
    assert.equal(categoryName('ostalo', 'en'), 'Other')
  })
})
