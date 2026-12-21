// Tests for the name rules that sort "Ostalo" products into types. Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ostaloType } from './ostaloTypes.ts'

describe('ostaloType', () => {
  it('calls a chocolate bar Čokolada', () => {
    assert.equal(ostaloType('cokolada mlijecna sa ljesnjacima 150g torras'), 'Čokolada')
  })

  it('does not call hot chocolate for drinking a chocolate bar', () => {
    assert.equal(ostaloType('cokolada vruca ciobar x5kom'), 'Kakao i topla čokolada')
  })
})
