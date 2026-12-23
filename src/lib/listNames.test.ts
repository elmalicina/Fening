// Tests for the automatic list names (ticket 11). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nextUnnamedName, showListName } from './listNames.ts'

describe('nextUnnamedName', () => {
  it('starts at 1 when there are no lists', () => {
    assert.equal(nextUnnamedName([]), 'Lista bez imena 1')
  })

  it('ignores lists the User has renamed', () => {
    assert.equal(nextUnnamedName(['Sedmična kupovina', 'Party']), 'Lista bez imena 1')
  })

  it('uses one more than the highest number', () => {
    assert.equal(nextUnnamedName(['Lista bez imena 1', 'Lista bez imena 2']), 'Lista bez imena 3')
  })

  it('does not fill gaps, so a number is never used twice at once', () => {
    assert.equal(nextUnnamedName(['Lista bez imena 1', 'Lista bez imena 4']), 'Lista bez imena 5')
  })

  it('reads numbers as numbers, not text (10 is more than 9)', () => {
    assert.equal(nextUnnamedName(['Lista bez imena 9', 'Lista bez imena 10']), 'Lista bez imena 11')
  })

  it('counts the old English names, so their numbers are not used again', () => {
    assert.equal(nextUnnamedName(['Unnamed list 1', 'Unnamed list 2']), 'Lista bez imena 3')
    assert.equal(nextUnnamedName(['Unnamed list 4', 'Lista bez imena 2']), 'Lista bez imena 5')
  })

  it('does not count names that only look similar', () => {
    assert.equal(nextUnnamedName(['Lista bez imena 3 kopija', 'Moja Lista bez imena 7']), 'Lista bez imena 1')
  })
})

describe('showListName', () => {
  it('shows an automatic name in Bosnian, also an old English one', () => {
    assert.equal(showListName('Unnamed list 2', 'bs'), 'Lista bez imena 2')
    assert.equal(showListName('Lista bez imena 2', 'bs'), 'Lista bez imena 2')
  })

  it('shows an automatic name in English', () => {
    assert.equal(showListName('Lista bez imena 3', 'en'), 'Unnamed list 3')
  })

  it('never changes a name the User typed', () => {
    assert.equal(showListName('Sedmična kupovina', 'en'), 'Sedmična kupovina')
    assert.equal(showListName('Unnamed list 3 copy', 'bs'), 'Unnamed list 3 copy')
  })
})
