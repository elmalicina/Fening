// Submit a price (ticket 14): /submit?product=123 (optionally &store=konzum).
// A logged-in User reports the price they saw for one Product at one Store.
// It is checked by an Admin before anyone else sees it.
// Stores that already have a scraped (online) price cannot be chosen.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import type { Store } from '../lib/compare'
import { loadStores, localDate } from '../lib/prices'
import { getProduct, type Product } from '../lib/products'
import { storesWithScrapedPrice, submitPrice } from '../lib/submissions'
import { parsePrice, validateSeenOn, validateSubmittedPrice } from '../lib/validation'

type Loaded = {
  productId: number
  product: Product | null // null = no Product with this id
  stores: Store[]
  scraped: Set<string> // Store ids that already have an online price
  failed: boolean
}

function SubmitPrice() {
  const [params] = useSearchParams()
  const productId = Number(params.get('product'))
  const validId = Number.isInteger(productId) && productId > 0
  const today = localDate(new Date())

  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [storeId, setStoreId] = useState(params.get('store') ?? '')
  const [price, setPrice] = useState('')
  const [seenOn, setSeenOn] = useState(today)
  const [errors, setErrors] = useState<{ store?: string; price?: string; seenOn?: string }>({})
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!validId) return
    let cancelled = false // ignore the answer if the page changed meanwhile

    Promise.all([getProduct(productId), loadStores(), storesWithScrapedPrice(productId)]).then(
      ([product, stores, scraped]) => {
        if (!cancelled) setLoaded({ productId, product, stores, scraped, failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ productId, product: null, stores: [], scraped: new Set(), failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [productId, validId])

  const current = loaded?.productId === productId ? loaded : null

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!current?.product) return

    // Check everything first, and show every problem at once
    const found = {
      store: !storeId || current.scraped.has(storeId) ? 'Choose a store.' : undefined,
      price: validateSubmittedPrice(price) ?? undefined,
      seenOn: validateSeenOn(seenOn, today) ?? undefined,
    }
    setErrors(found)
    if (found.store || found.price || found.seenOn) return

    setSending(true) // disables the button, so a double click sends only one
    setSendError(null)
    try {
      await submitPrice({ productId, storeId, price: parsePrice(price)!, seenOn })
      setSent(true)
      setPrice('') // ready for another Store
      setStoreId('')
    } catch {
      // The database refuses when a rule is broken (for example the Store got
      // an online price in the meantime), so explain the likely reasons.
      setSendError('Couldn’t send the price. The store may have an online price now. Try again or choose another store.')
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
        <h1 className="mt-2 text-2xl sm:text-3xl">Submit a price</h1>
        <p className="mt-1 text-sm text-muted">
          Saw a price in a store? Send it in. An admin checks it before it is shown to anyone.
        </p>
        <Link to="/submit/receipt" className="mt-2 inline-block text-sm font-semibold text-blue hover:underline">
          Have a receipt? Send several prices at once ›
        </Link>
      </div>

      {!validId ? (
        <p role="alert" className="text-danger">
          No product chosen. Find a product in search and click “Submit a price”.
        </p>
      ) : !current ? (
        <p role="status" className="text-muted">
          Loading…
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          Couldn’t load the product. Try again later.
        </p>
      ) : !current.product ? (
        <p role="alert" className="text-danger">
          This product was not found.
        </p>
      ) : (
        <>
          <div className="border border-line bg-surface p-4">
            <p className="font-heading text-lg font-semibold">{current.product.name}</p>
            <p className="text-sm text-muted">
              {[current.product.brand, current.product.size_label].filter(Boolean).join(' · ')}
            </p>
          </div>

          {sent && (
            <div role="status" className="flex flex-col items-start gap-2 border border-line bg-surface p-4">
              <p className="font-semibold">Thank you! Your price was sent and waits for an admin.</p>
              <Link to="/submissions" className="text-sm font-semibold text-blue hover:underline">
                See my submissions ›
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 font-medium">Store</legend>
              {current.stores.map((store) => {
                const hasOnlinePrice = current.scraped.has(store.id)
                return (
                  <label
                    key={store.id}
                    className={`flex min-h-12 items-center gap-3 border px-3 ${
                      storeId === store.id ? 'border-navy' : 'border-line'
                    } ${hasOnlinePrice ? 'cursor-not-allowed bg-page text-muted' : 'cursor-pointer bg-surface'}`}
                  >
                    <input
                      type="radio"
                      name="store"
                      value={store.id}
                      checked={storeId === store.id}
                      disabled={hasOnlinePrice}
                      onChange={() => setStoreId(store.id)}
                    />
                    <span className="font-medium">{store.name}</span>
                    {/* a scraped price wins, so there is nothing to submit here */}
                    {hasOnlinePrice && <span className="ml-auto text-xs">Has an online price</span>}
                  </label>
                )
              })}
              {errors.store && (
                <span role="alert" className="text-sm text-danger">
                  {errors.store}
                </span>
              )}
            </fieldset>

            <TextField
              label="Price (KM)"
              inputMode="decimal" // phones show a number keyboard with a decimal mark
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

            {sendError && (
              <p role="alert" className="text-danger">
                {sendError}
              </p>
            )}

            <Button type="submit" disabled={sending} className="self-start">
              {sending ? 'Sending…' : 'Send price'}
            </Button>
          </form>
        </>
      )}
    </div>
  )
}

export default SubmitPrice
