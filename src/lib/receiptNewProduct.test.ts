// Tests for filling in "New product" from a receipt line. Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { emptyLine } from './receiptForm.ts'
import { fillNewProduct, readNewProduct } from './receiptNewProduct.ts'
import { prepareProducts } from './receiptSuggestions.ts'
import { validateSize, validateUnit } from './validation.ts'

// Short form: [name, brand, size, unit]
const read = (receiptName: string) => {
  const { name, brand, size, unit } = readNewProduct(receiptName)
  return [name, brand, size, unit]
}
const empty = emptyLine().newProduct

describe('readNewProduct', () => {
  it('takes the name, a known brand and the size apart', () => {
    assert.deepEqual(read('JOGURT DUKAT 0,5L'), ['Jogurt', 'Dukat', '500', 'ml'])
    assert.deepEqual(read('VODA RADENSKA 1,5L'), ['Voda', 'Radenska', '1,5', 'l'])
  })

  it('reads the lines of the two real receipts', () => {
    assert.deepEqual(read('CIPS 90G PAPRIKA TUBA CIPS0'), ['Cips paprika tuba cips0', '', '90', 'g'])
    assert.deepEqual(read('BOMBONE GUMENE 80G BEBETO PEA'), ['Bombone gumene bebeto pea', '', '80', 'g'])
    assert.deepEqual(read('COKOLADA 50G SNICKERS'), ['Cokolada snickers', '', '50', 'g'])
    assert.deepEqual(read('BARNI COKOLADA 150G'), ['Barni cokolada', '', '150', 'g'])
    assert.deepEqual(read('DESERT COK ZC 15G'), ['Desert cok zc', '', '15', 'g'])
    assert.deepEqual(read('PATOS ROLL 100G'), ['Patos roll', '', '100', 'g'])
    assert.deepEqual(read('URECICA PE MALA'), ['Urecica pe mala', '', '', ''])
  })

  it('keeps the fat percentage in the name, also without spaces', () => {
    assert.deepEqual(read('MLIJ.DUK.2,8%1L'), ['Mlij duk 2,8%', '', '1', 'l'])
  })

  it('takes out a brand of two words', () => {
    assert.deepEqual(read('KAFA ZLATNA DZEZVA 500G'), ['Kafa', 'Zlatna džezva', '500', 'g'])
  })

  it('reads pieces', () => {
    assert.deepEqual(read('JAJA 10/1'), ['Jaja', '', '10', 'kom'])
    assert.deepEqual(read('JAJA 10 KOM'), ['Jaja', '', '10', 'kom'])
  })

  it('leaves the size of a multipack in the name', () => {
    assert.deepEqual(read('VODA 6X1,5L'), ['Voda 6x1,5l', '', '', ''])
  })

  it('gives a size and unit the form accepts', () => {
    for (const name of ['SOK 0,33L', 'SOK 2DL', 'BRASNO 1KG', 'SIR 250GR', 'JAJA 30/1']) {
      const found = readNewProduct(name)
      assert.equal(validateSize(found.size), null, name)
      assert.equal(validateUnit(found.unit), null, name)
    }
  })
})

describe('guessing the brand', () => {
  // Some Products in Fening. Milka is not in the scraper's list of brands.
  const products = prepareProducts([
    { id: 1, name: 'Mlijeko trajno 1 l Dukat', brand: 'Dukat', size_label: '1 l' },
    { id: 2, name: 'Bombone gumene 2kg', brand: null, size_label: '2 kg' },
    { id: 3, name: 'Čokolada mala 80g Milka', brand: 'Milka', size_label: '80 g' },
  ])
  const guess = (receiptName: string) => {
    const { name, brand } = readNewProduct(receiptName, products)
    return [name, brand]
  }

  it('takes the word no Product has, wherever it is', () => {
    assert.deepEqual(guess('COKOLADA 50G SNICKERS'), ['Cokolada', 'Snickers'])
    assert.deepEqual(guess('BARNI COKOLADA 150G'), ['Cokolada', 'Barni'])
    assert.deepEqual(guess('BOMBONE GUMENE 80G BEBETO PEA'), ['Bombone gumene pea', 'Bebeto'])
  })

  it('understands a shortened known brand', () => {
    assert.deepEqual(guess('MLIJ.DUK.2,8%1L'), ['Mlij 2,8%', 'Dukat'])
  })

  it('knows the brands of Products added later', () => {
    assert.deepEqual(guess('COKOLADA MILKA 100G'), ['Cokolada', 'Milka'])
  })

  it('prefers a known brand that is written out', () => {
    assert.deepEqual(guess('XYZW MLIJEKO DUKAT 1L'), ['Xyzw mlijeko', 'Dukat'])
  })

  it('does not take an ordinary word for a brand', () => {
    assert.deepEqual(guess('PIVO 0,5L'), ['Pivo', ''])
    assert.deepEqual(guess('KEKSICI 50G'), ['Keksici', ''])
    assert.deepEqual(guess('URECICA PE MALA'), ['Urecica pe mala', '']) // V read as U
  })

  it('keeps the name when the brand is the only word', () => {
    assert.deepEqual(guess('NUTELLA 400G'), ['Nutella', 'Nutella'])
  })

  it('guesses nothing while the Products are not loaded', () => {
    assert.equal(readNewProduct('COKOLADA 50G SNICKERS').brand, '')
  })
})

describe('fillNewProduct', () => {
  it('fills the empty fields, but never the category or barcode', () => {
    assert.deepEqual(fillNewProduct(empty, 'JOGURT DUKAT 0,5L'), {
      category: '',
      brand: 'Dukat',
      name: 'Jogurt',
      size: '500',
      unit: 'ml',
      barcode: '',
    })
  })

  it('never changes what the User typed', () => {
    const typed = { category: 'jogurt', brand: 'Meggle', name: 'Moj jogurt', size: '1', unit: 'kg', barcode: '123' }
    assert.deepEqual(fillNewProduct(typed, 'JOGURT DUKAT 0,5L'), typed)
  })

  it('does not mix a typed size with the unit from the receipt', () => {
    const filled = fillNewProduct({ ...empty, size: '500' }, 'JOGURT DUKAT 1KG')
    assert.deepEqual([filled.size, filled.unit], ['500', ''])
  })
})
