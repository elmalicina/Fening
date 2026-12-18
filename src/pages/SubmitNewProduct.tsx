// Submit a new Product (ticket 15): /submit/new
// A logged-in User reports a Product that is not in Fening yet, with the
// price they saw. An Admin checks it: they create the Product or link it to
// one that already exists, so there are no duplicates. Nothing is shown to
// anyone else before that.
import { useEffect, useId, useState, type ReactNode, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { MAIN_CATEGORIES } from '../lib/categories'
import type { Store } from '../lib/compare'
import { loadStores, localDate } from '../lib/prices'
import { submitNewProduct } from '../lib/submissions'
import {
  parsePrice,
  parseSize,
  UNITS,
  validateBarcode,
  validateBrand,
  validateCategory,
  validateProductName,
  validateSeenOn,
  validateSize,
  validateSubmittedPrice,
  validateUnit,
} from '../lib/validation'

// One message per field; undefined = nothing wrong
type Errors = Partial<
  Record<'store' | 'category' | 'brand' | 'name' | 'size' | 'unit' | 'price' | 'seenOn' | 'barcode', string>
>

// What the unit codes mean, for the dropdown
const UNIT_NAMES: Record<string, string> = {
  g: 'g (grams)',
  kg: 'kg (kilograms)',
  ml: 'ml (millilitres)',
  l: 'l (litres)',
  kom: 'kom (pieces)',
}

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
  const [barcode, setBarcode] = useState('')

  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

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
      store: storeId ? undefined : 'Choose a store.',
      category: validateCategory(category) ?? undefined,
      brand: validateBrand(brand) ?? undefined,
      name: validateProductName(name) ?? undefined,
      size: validateSize(size) ?? undefined,
      unit: validateUnit(unit) ?? undefined,
      price: validateSubmittedPrice(price) ?? undefined,
      seenOn: validateSeenOn(seenOn, today) ?? undefined,
      barcode: validateBarcode(barcode) ?? undefined,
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
      setSendError('Couldn’t send the product. Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <Link to="/search" className="text-sm font-semibold text-blue hover:underline">
          ← Back to search
        </Link>
        <h1 className="mt-2 text-2xl sm:text-3xl">Submit a new product</h1>
        <p className="mt-1 text-sm text-muted">
          Can’t find a product in Fening? Tell us about it and the price you saw. An admin checks it before it is
          shown to anyone.
        </p>
      </div>

      {sent && (
        <div role="status" className="flex flex-col items-start gap-2 border border-line bg-surface p-4">
          <p className="font-semibold">Thank you! Your product was sent and waits for an admin.</p>
          <Link to="/submissions" className="text-sm font-semibold text-blue hover:underline">
            See my submissions ›
          </Link>
        </div>
      )}

      {loadFailed ? (
        <p role="alert" className="text-danger">
          Couldn’t load the stores. Try again later.
        </p>
      ) : !stores ? (
        <p role="status" className="text-muted">
          Loading…
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 font-medium">Store</legend>
            {stores.map((store) => (
              <label
                key={store.id}
                className={`flex min-h-12 cursor-pointer items-center gap-3 border bg-surface px-3 ${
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

          <SelectField
            label="Category"
            value={category}
            onChange={setCategory}
            error={errors.category}
          >
            <option value="">Choose a category</option>
            {/* every subcategory, grouped under its main category, also the ones
                with no products yet; the saved value is the category id */}
            {MAIN_CATEGORIES.map((main) => (
              <optgroup key={main.id} label={main.name}>
                {main.subcategories.map((sub) => (
                  <option key={sub.id} value={sub.category}>
                    {sub.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>

          <TextField
            label="Brand"
            placeholder="Meggle"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            errors={errors.brand ? [errors.brand] : []}
          />

          <TextField
            label="Product name"
            placeholder="Trajno mlijeko 2,8%"
            value={name}
            onChange={(e) => setName(e.target.value)}
            errors={errors.name ? [errors.name] : []}
          />

          {/* size and unit side by side: "0,5" + "l" */}
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Package size"
              inputMode="decimal" // phones show a number keyboard with a decimal mark
              placeholder="0,5"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              errors={errors.size ? [errors.size] : []}
            />
            <SelectField label="Unit" value={unit} onChange={setUnit} error={errors.unit}>
              <option value="">Choose</option>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {UNIT_NAMES[u]}
                </option>
              ))}
            </SelectField>
          </div>

          <TextField
            label="Price (KM)"
            inputMode="decimal"
            placeholder="1,89"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            errors={errors.price ? [errors.price] : []}
          />

          <TextField
            label="Date you saw it"
            type="date"
            max={today} // the date picker offers no days in the future
            value={seenOn}
            onChange={(e) => setSeenOn(e.target.value)}
            errors={errors.seenOn ? [errors.seenOn] : []}
          />

          <TextField
            label="Barcode (optional)"
            inputMode="numeric" // phones show a digits-only keyboard
            placeholder="The number under the stripes on the package"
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
            {sending ? 'Sending…' : 'Send product'}
          </Button>
        </form>
      )}
    </div>
  )
}

// A labelled dropdown with its error right below it, styled like TextField.
function SelectField({
  label,
  value,
  onChange,
  error,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  children: ReactNode // the <option> elements
}) {
  const errorId = useId()
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-medium">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="min-h-12 cursor-pointer border border-line-strong bg-surface px-3 text-navy transition-colors focus:border-navy aria-invalid:border-danger"
      >
        {children}
      </select>
      {error && (
        <span id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </span>
      )}
    </label>
  )
}

export default SubmitNewProduct
