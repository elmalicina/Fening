// Tests for the brand suggestions in the Admin "Missing brands" tab (ticket 20). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkNewSpelling, findBrand, suggestBrands, type Brand } from './brands.ts'

const brand = (id: number, name: string, aliases: string[]): Brand => ({ id, name, aliases })
const brands = [
  brand(1, 'Meggle', ['meggle']),
  brand(2, 'Dukat', ['dukat', 'dukatos']),
  brand(3, 'Tešanjski kiseljak', ['tesanski kiseljak', 'tesanjski kiseljak']),
  brand(4, 'Pomorze', ['pomorze', 'pomorzanka']),
]
const names = (list: Brand[]) => list.map((item) => item.name)

describe('suggestBrands', () => {
  it('suggests a brand whose name or spelling is a word of the product name', () => {
    assert.deepEqual(names(suggestBrands('Mlijeko Meggle 1l', brands)), ['Meggle'])
    assert.deepEqual(names(suggestBrands('Gouda Pomorzanka 200 g', brands)), ['Pomorze'])
  })

  it('ignores capitals and č, ć, š, ž, đ', () => {
    assert.deepEqual(names(suggestBrands('VODA TEŠANJSKI KISELJAK 1,5 l', brands)), ['Tešanjski kiseljak'])
  })

  it('also suggests a close spelling (one starts with the other, at least 4 letters)', () => {
    assert.deepEqual(names(suggestBrands('Sir Pomorz 200 g', brands)), ['Pomorze'])
  })

  it('suggests nothing when no word fits', () => {
    assert.deepEqual(suggestBrands('Hljeb planinski', brands), [])
  })

  it('puts the best fit first and shows at most `limit`', () => {
    const list = [brand(1, 'Kiseljak', ['kiseljak']), brand(2, 'Sarajevski kiseljak', ['sarajevski kiseljak'])]
    assert.deepEqual(names(suggestBrands('Voda Sarajevski kiseljak 1 l', list)), ['Sarajevski kiseljak', 'Kiseljak'])
    assert.equal(suggestBrands('Voda Sarajevski kiseljak 1 l', list, 1).length, 1)
  })
})

describe('findBrand', () => {
  it('finds a brand by the name that was typed, ignoring capitals, spaces and diacritics', () => {
    assert.equal(findBrand('  MEGGLE ', brands)?.id, 1)
    assert.equal(findBrand('tesanjski  kiseljak', brands)?.id, 3)
  })

  it('finds nothing for a new brand', () => {
    assert.equal(findBrand('Podravka', brands), undefined)
    assert.equal(findBrand('   ', brands), undefined)
  })
})

describe('checkNewSpelling', () => {
  const pomorze = brands[3]

  it('accepts a new spelling and writes it the way names are compared', () => {
    assert.deepEqual(checkNewSpelling('  Pomorzanka  Sir', pomorze, brands), { ok: true, spelling: 'pomorzanka sir' })
    assert.deepEqual(checkNewSpelling('TEŠANJSKI', brands[2], brands), { ok: true, spelling: 'tesanjski' })
  })

  it('refuses an empty spelling, or one without letters or digits', () => {
    assert.deepEqual(checkNewSpelling('   ', pomorze, brands), { ok: false, error: 'Type a spelling of at least 2 letters.' })
    assert.deepEqual(checkNewSpelling('!!', pomorze, brands), { ok: false, error: 'Type a spelling of at least 2 letters.' })
  })

  it('refuses a spelling the brand already has, whatever the capitals', () => {
    assert.deepEqual(checkNewSpelling('POMORZANKA', pomorze, brands), {
      ok: false,
      error: '“pomorzanka” is already a spelling of Pomorze.',
    })
    // the brand name itself counts too
    assert.equal(checkNewSpelling('pomorze', pomorze, brands).ok, false)
  })

  it('refuses a spelling that belongs to another brand and names that brand', () => {
    assert.deepEqual(checkNewSpelling('Dukatos', pomorze, brands), {
      ok: false,
      error: '“dukatos” already belongs to Dukat.',
    })
  })

  it('refuses a spelling that is too long', () => {
    const result = checkNewSpelling('a'.repeat(61), pomorze, brands)
    assert.deepEqual(result, { ok: false, error: 'A spelling must be at most 60 characters.' })
  })
})
