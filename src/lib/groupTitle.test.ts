// The readable name of a comparison group, e.g. "Cheese hard and semi-hard". Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { groupTitle } from './groupTitle.ts'

describe('the title of a comparison group', () => {
  it('is the category and the attribute values, in Bosnian', () => {
    assert.equal(groupTitle('sir|vrsta=tvrdi i polutvrdi', 'bs'), 'Sir tvrdi i polutvrdi')
    assert.equal(groupTitle('cokolada|vrsta=tamna|secer=sa šećerom', 'bs'), 'Čokolada tamna · sa šećerom')
  })

  it('translates the category and the values in English', () => {
    assert.equal(groupTitle('sir|vrsta=tvrdi i polutvrdi', 'en'), 'Cheese hard and semi-hard')
    assert.equal(groupTitle('cokolada|vrsta=tamna|secer=sa šećerom', 'en'), 'Chocolate dark · with sugar')
    assert.equal(groupTitle('keksi|vrsta=napolitanke', 'en'), 'Biscuits and cakes wafers')
  })

  it('leaves out unknown amounts and ordinary values, and keeps a word it cannot translate', () => {
    assert.equal(
      groupTitle('kefir|vrsta=surutka|okus=obični|masnoća=nepoznato', 'bs'),
      'Kefir i surutka surutka · obični',
    )
    assert.equal(groupTitle('sir|vrsta=nova vrsta', 'en'), 'Cheese nova vrsta')
  })

  it('does not repeat the first word of the category as a value', () => {
    assert.equal(groupTitle('bombone|vrsta=bombone', 'bs'), 'Bombone i žvake')
    assert.equal(groupTitle('bombone|vrsta=bombone', 'en'), 'Candy and chewing gum')
    assert.equal(groupTitle('kefir|vrsta=kefir|okus=obični|masnoća=nepoznato', 'en'), 'Kefir and whey plain')
  })

  it('still names the other values of that category', () => {
    assert.equal(groupTitle('bombone|vrsta=lizala', 'en'), 'Candy and chewing gum lollipops')
    assert.equal(groupTitle('bombone|vrsta=lizala', 'bs'), 'Bombone i žvake lizala')
  })
})
