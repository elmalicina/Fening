// Submit a new Product (ticket 15): /submit/new
// A logged-in User reports a Product that is not in Fening yet, with the
// price they saw. An Admin checks it: they create the Product or link it to
// one that already exists, so there are no duplicates. Nothing is shown to
// anyone else before that.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '../components/Button'
import { CategoryField, UnitField } from '../components/SelectField'
import Mascot from '../components/Mascot'
import TextField from '../components/TextField'
import type { Store } from '../lib/compare'
import { loadStores, localDate } from '../lib/prices'
import { submitNewProduct } from '../lib/submissions'
import {
  parsePrice,
  parseSize,
  validateBarcode,
  validateBrand,
  validateCategory,
  validateProductName,
  validateSeenOn,
  validateSize,
  validateSubmittedPrice,
  validateUnit,
} from '../lib/validation'
import { useT } from '../lib/language'

// One message per field; undefined = nothing wrong
type Errors = Partial<
  Record<'store' | 'category' | 'brand' | 'name' | 'size' | 'unit' | 'price' | 'seenOn' | 'barcode', string>
>

function SubmitNewProduct() {
  const today = localDate(new Date())

  const [stores, setStores] = useState<Store[] | null>(null) // null = still loading
  const [loadFailed, setLoadFailed] = useState(false)

  // One state per field. Text fields keep exactly what was typed; it is
  // checked and turned into numbers only when the form is sent.
  const [storeId, setStoreId] = useState('')
  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')
  const [name, setName] = useState('')
  const [size, setSize] = useState('')
  const [unit, setUnit] = useState('')
  const [price, setPrice] = useState('')
  const [seenOn, setSeenOn] = useState(today)
  // The Scan page links here with the barcode it could not find (?barcode=...)
  const [params] = useSearchParams()
  const [barcode, setBarcode] = useState(() => params.get('barcode') ?? '')

  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const { language, t } = useT()

  useEffect(() => {
    let cancelled = false // ignore the answer if we left the page meanwhile
    loadStores().then(
      (loaded) => {
        if (!cancelled) setStores(loaded)
      },
      () => {
        if (!cancelled) setLoadFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    // Check everything first, and show every problem at once
    const found: Errors = {
      store: storeId ? undefined : t('submit.chooseStore'),
      category: validateCategory(category, language) ?? undefined,
      brand: validateBrand(brand, language) ?? undefined,
      name: validateProductName(name, language) ?? undefined,
      size: validateSize(size, language) ?? undefined,
      unit: validateUnit(unit, language) ?? undefined,
      price: validateSubmittedPrice(price, language) ?? undefined,
      seenOn: validateSeenOn(seenOn, today, language) ?? undefined,
      barcode: validateBarcode(barcode, language) ?? undefined,
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return

    setSending(true) // disables the button, so a double click sends only one
    setSendError(null)
    setSent(false)
    try {
      await submitNewProduct({
        storeId,
        category,
        brand,
        name,
        size: parseSize(size)!, // the checks above made sure these are numbers
        unit,
        // the barcode is optional; spaces and dashes are removed before saving
        barcode: barcode.trim() ? barcode.replace(/[\s-]/g, '') : null,
        price: parsePrice(price)!,
        seenOn,
      })
      setSent(true)
      // Empty the form for the next Product. Store and date stay: people
      // often send several Products from the same shopping trip.
      setCategory('')
      setBrand('')
      setName('')
      setSize('')
      setUnit('')
      setPrice('')
      setBarcode('')
    } catch {
      setSendError(t('newProduct.failed'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <Link to="/search" className="text-sm font-semibold text-blue hover:underline">
          {t('submit.back')}
        </Link>
        <h1 className="mt-2 text-2xl sm:text-3xl">{t('newProduct.title')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('newProduct.intro')}
        </p>
        <Link to="/submit/receipt" className="mt-2 inline-block text-sm font-semibold text-blue hover:underline">
          {t('submit.haveReceipt')}
        </Link>
      </div>

      {sent && (
        <div>
          <Mascot pose="success" className="ml-6 h-28" />
          <div role="status" className="flex flex-col items-start gap-2 border border-line bg-surface p-5">
            <p className="font-semibold">{t('newProduct.sent')}</p>
            <Link to="/submissions" className="text-sm font-semibold text-blue hover:underline">
              {t('submit.seeMine')}
            </Link>
          </div>
        </div>
      )}

      {loadFailed ? (
        <p role="alert" className="text-danger">
          {t('newProduct.storesFailed')}
        </p>
      ) : !stores ? (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 font-medium">{t('submit.store')}</legend>
            {stores.map((store) => (
              <label
                key={store.id}
                className={`flex min-h-12 cursor-pointer items-center gap-3 border bg-surface px-4 ${
                  storeId === store.id ? 'border-navy' : 'border-line'
                }`}
              >
                <input
                  type="radio"
                  name="store"
                  value={store.id}
                  checked={storeId === store.id}
                  onChange={() => setStoreId(store.id)}
                />
                <span className="font-medium">{store.name}</span>
              </label>
            ))}
            {errors.store && (
              <span role="alert" className="text-sm text-danger">
                {errors.store}
              </span>
            )}
          </fieldset>

          <CategoryField value={category} onChange={setCategory} error={errors.category} />

          <TextField
            label={t('field.brand')}
            placeholder="Meggle"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            errors={errors.brand ? [errors.brand] : []}
          />

          <TextField
            label={t('field.productName')}
            placeholder="Trajno mlijeko 2,8%"
            value={name}
            onChange={(e) => setName(e.target.value)}
            errors={errors.name ? [errors.name] : []}
          />

          {/* size and unit side by side: "0,5" + "l" */}
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label={t('field.packageSize')}
              inputMode="decimal" // phones show a number keyboard with a decimal mark
              placeholder="0,5"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              errors={errors.size ? [errors.size] : []}
            />
            <UnitField value={unit} onChange={setUnit} error={errors.unit} />
          </div>

          <TextField
            label={t('submit.price')}
            inputMode="decimal"
            placeholder="1,89"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            errors={errors.price ? [errors.price] : []}
          />

          <TextField
            label={t('submit.seenOn')}
            type="date"
            max={today} // the date picker offers no days in the future
            value={seenOn}
            onChange={(e) => setSeenOn(e.target.value)}
            errors={errors.seenOn ? [errors.seenOn] : []}
          />

          <TextField
            label={t('field.barcodeOptional')}
            inputMode="numeric" // phones show a digits-only keyboard
            placeholder={t('field.barcodePlaceholder')}
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            errors={errors.barcode ? [errors.barcode] : []}
          />

          {sendError && (
            <p role="alert" className="text-danger">
              {sendError}
            </p>
          )}

          <Button type="submit" disabled={sending} className="self-start">
            {sending ? t('forgot.sending') : t('newProduct.send')}
          </Button>
        </form>
      )}
    </div>
  )
}

export default SubmitNewProduct
