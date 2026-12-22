// Tests for the list-name check (ticket 11). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  MAX_BRAND_LENGTH,
  MAX_LIST_NAME_LENGTH,
  MAX_PRODUCT_NAME_LENGTH,
  MAX_SIZE,
  MAX_SUBMITTED_PRICE,
  parsePrice,
  parseSize,
  validateBarcode,
  validateBrand,
  validateCategory,
  validateListName,
  validateProductName,
  validateSeenOn,
  validateSize,
  validateSubmittedPrice,
  validateUnit,
  validateUsername,
  MAX_USERNAME_LENGTH,
} from './validation.ts'

describe('validateListName', () => {
  it('accepts a normal name', () => {
    assert.equal(validateListName('Weekly shopping'), null)
  })

  it('refuses an empty name', () => {
    assert.equal(validateListName(''), 'List name is required.')
  })

  it('refuses a name of only spaces', () => {
    assert.equal(validateListName('   '), 'List name is required.')
  })

  it('accepts exactly the maximum length', () => {
    assert.equal(validateListName('a'.repeat(MAX_LIST_NAME_LENGTH)), null)
  })

  it('refuses one character over the maximum', () => {
    assert.match(validateListName('a'.repeat(MAX_LIST_NAME_LENGTH + 1)) ?? '', /at most 60/)
  })

  it('does not count spaces around the name', () => {
    assert.equal(validateListName(`  ${'a'.repeat(MAX_LIST_NAME_LENGTH)}  `), null)
  })

  it('counts an emoji as one character, like the database', () => {
    // '🛒' is 2 in JavaScript's .length but 1 character in Postgres
    assert.equal(validateListName('🛒'.repeat(MAX_LIST_NAME_LENGTH)), null)
  })

  it('accepts letters with diacritics', () => {
    assert.equal(validateListName('Kupovina za vikend – čćšžđ'), null)
  })
})

// Tests for the price submission checks (ticket 14).
describe('parsePrice', () => {
  it('reads a comma or a dot as the decimal mark', () => {
    assert.equal(parsePrice('1,89'), 1.89)
    assert.equal(parsePrice('1.89'), 1.89)
  })

  it('reads whole numbers and ignores spaces around the price', () => {
    assert.equal(parsePrice(' 2 '), 2)
  })

  it('refuses more than 2 decimals, letters and empty text', () => {
    assert.equal(parsePrice('1.899'), null)
    assert.equal(parsePrice('1,8a'), null)
    assert.equal(parsePrice('KM 2'), null)
    assert.equal(parsePrice(''), null)
  })

  it('refuses negative numbers', () => {
    assert.equal(parsePrice('-1'), null)
  })
})

describe('validateSubmittedPrice', () => {
  it('accepts a normal price', () => {
    assert.equal(validateSubmittedPrice('1,89'), null)
  })

  it('asks for a price when empty', () => {
    assert.equal(validateSubmittedPrice('  '), 'Price is required.')
  })

  it('explains the format when the text is not a price', () => {
    assert.match(validateSubmittedPrice('cheap') ?? '', /for example 1,89/)
  })

  it('refuses 0', () => {
    assert.equal(validateSubmittedPrice('0'), 'Price must be more than 0.')
  })

  it('accepts just under the limit and refuses the limit itself', () => {
    assert.equal(validateSubmittedPrice(String(MAX_SUBMITTED_PRICE - 0.01)), null)
    assert.match(validateSubmittedPrice(String(MAX_SUBMITTED_PRICE)) ?? '', /less than/)
  })
})

describe('validateSeenOn', () => {
  const today = '2026-12-16'

  it('accepts today and earlier days', () => {
    assert.equal(validateSeenOn(today, today), null)
    assert.equal(validateSeenOn('2026-12-01', today), null)
  })

  it('refuses tomorrow', () => {
    assert.equal(validateSeenOn('2026-12-17', today), 'The date cannot be in the future.')
  })

  it('asks for a date when empty', () => {
    assert.equal(validateSeenOn('', today), 'Date is required.')
  })

  it('refuses text that is not a date', () => {
    assert.equal(validateSeenOn('16.12.2026', today), 'Enter a valid date.')
  })
})

// Tests for the new-Product checks (ticket 15).
describe('validateProductName and validateBrand', () => {
  it('accept normal text, also with diacritics', () => {
    assert.equal(validateProductName('Čokoladno mlijeko'), null)
    assert.equal(validateBrand('Meggle'), null)
  })

  it('ask for a value when empty or only spaces', () => {
    assert.equal(validateProductName('   '), 'Product name is required.')
    assert.equal(validateBrand(''), 'Brand is required.')
  })

  it('accept the maximum length and refuse one character more', () => {
    assert.equal(validateProductName('a'.repeat(MAX_PRODUCT_NAME_LENGTH)), null)
    assert.match(validateProductName('a'.repeat(MAX_PRODUCT_NAME_LENGTH + 1)) ?? '', /at most 120/)
    assert.equal(validateBrand('a'.repeat(MAX_BRAND_LENGTH)), null)
    assert.match(validateBrand('a'.repeat(MAX_BRAND_LENGTH + 1)) ?? '', /at most 60/)
  })
})

describe('validateCategory', () => {
  it('accepts a category from the list', () => {
    assert.equal(validateCategory('mlijeko'), null)
    assert.equal(validateCategory('ostalo'), null)
  })

  it('refuses an empty or unknown category', () => {
    assert.equal(validateCategory(''), 'Choose a category.')
    assert.equal(validateCategory('pivo'), 'Choose a category from the list.')
  })
})

describe('parseSize and validateSize', () => {
  it('reads a comma or a dot, and up to 3 decimals', () => {
    assert.equal(parseSize('0,5'), 0.5)
    assert.equal(parseSize('0.125'), 0.125)
    assert.equal(parseSize(' 500 '), 500)
    assert.equal(parseSize('0.1234'), null)
    assert.equal(parseSize('1 l'), null)
  })

  it('accepts a normal size', () => {
    assert.equal(validateSize('1'), null)
  })

  it('asks for a size, explains the format and refuses 0', () => {
    assert.equal(validateSize(''), 'Package size is required.')
    assert.match(validateSize('big') ?? '', /for example 0,5/)
    assert.equal(validateSize('0'), 'Package size must be more than 0.')
  })

  it('refuses the limit itself', () => {
    assert.match(validateSize(String(MAX_SIZE)) ?? '', /less than/)
  })
})

describe('validateUnit', () => {
  it('accepts every unit from the list', () => {
    for (const unit of ['g', 'kg', 'ml', 'l', 'kom']) assert.equal(validateUnit(unit), null)
  })

  it('refuses an empty or unknown unit', () => {
    assert.equal(validateUnit(''), 'Choose a unit.')
    assert.equal(validateUnit('dl'), 'Choose a unit from the list.')
  })
})

describe('validateBarcode', () => {
  it('accepts an empty barcode (it is optional)', () => {
    assert.equal(validateBarcode(''), null)
    assert.equal(validateBarcode('   '), null)
  })

  it('accepts real EAN-13 and EAN-8 barcodes, also with spaces', () => {
    assert.equal(validateBarcode('4006381333931'), null)
    assert.equal(validateBarcode('96385074'), null)
    assert.equal(validateBarcode('4006381 333931'), null)
  })

  it('catches a typo through the check digit', () => {
    assert.match(validateBarcode('4006381333932') ?? '', /not valid/)
  })

  it('refuses letters and a wrong length', () => {
    assert.equal(validateBarcode('40063813339A1'), 'A barcode has only digits.')
    assert.equal(validateBarcode('311407'), 'A barcode has 8, 12, 13 or 14 digits.') // a store article code
  })

  it('refuses a store’s own code for weighed food', () => {
    assert.match(validateBarcode('2000000000008') ?? '', /store’s own code/)
  })
})

describe('validateUsername', () => {
  it('accepts letters, numbers, dot, underscore and dash', () => {
    assert.equal(validateUsername('ajsa'), null)
    assert.equal(validateUsername('Merjem_99'), null)
    assert.equal(validateUsername('ana.k-2'), null)
  })

  it('accepts letters with diacritics', () => {
    assert.equal(validateUsername('Ajša'), null)
  })

  it('ignores spaces around the name', () => {
    assert.equal(validateUsername('  ajsa  '), null)
  })

  it('refuses an empty name', () => {
    assert.equal(validateUsername(''), 'Username is required.')
    assert.equal(validateUsername('   '), 'Username is required.')
  })

  it('refuses a name shorter than 3 characters', () => {
    assert.equal(validateUsername('ab'), 'Username must be at least 3 characters long.')
  })

  it('refuses a name longer than the limit', () => {
    assert.equal(
      validateUsername('a'.repeat(MAX_USERNAME_LENGTH + 1)),
      `Username must be at most ${MAX_USERNAME_LENGTH} characters.`,
    )
    assert.equal(validateUsername('a'.repeat(MAX_USERNAME_LENGTH)), null)
  })

  it('refuses spaces inside the name and other symbols', () => {
    const message = 'Username can only contain letters, numbers, dots, underscores and dashes.'
    assert.equal(validateUsername('ana k'), message)
    assert.equal(validateUsername('ana@k'), message)
    assert.equal(validateUsername('ana!'), message)
  })
})
