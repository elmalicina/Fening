// Tests for the message an Admin sees when saving a barcode fails. Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { saveBarcodeError } from './barcodeMessages.ts'

describe('saveBarcodeError', () => {
  it('says so when another product already has the barcode (unique index, 23505)', () => {
    assert.equal(
      saveBarcodeError({ code: '23505', message: 'duplicate key' }),
      'Another product already has this barcode.',
    )
  })

  it('says so when the database does not accept the barcode (check rule, 23514)', () => {
    assert.equal(saveBarcodeError({ code: '23514', message: 'check violation' }), 'This is not a valid barcode.')
  })

  it('says so when the database refuses because it is not an Admin (42501)', () => {
    assert.equal(
      saveBarcodeError({ code: '42501', message: 'permission denied' }),
      'Only Admins can set a barcode. Are you logged in as an Admin?',
    )
  })

  it('uses the database’s own words for anything else, and a plain sentence if there are none', () => {
    assert.equal(saveBarcodeError({ message: 'connection lost' }), 'connection lost')
    assert.equal(saveBarcodeError({ message: '' }), 'Couldn’t save the barcode. Try again.')
  })
})
