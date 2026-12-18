// Admin price entry (ticket 16): /admin/price?product=123 (optionally &store=konzum).
// An Admin enters or corrects the price of one Product at one Store directly,
// without the submission queue. It is shown in comparisons right away.
// Stores that have a scraped (online) price cannot be chosen: that price wins.
// A correction is simply a newer price; the newest one is shown.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { priceToday, type ListingPrice, type Store } from '../lib/compare'
import { loadPrices, loadStores, localDate } from '../lib/prices'
import { getProduct, type Product } from '../lib/products'
import { setAdminPrice, storesWithScrapedPrice } from '../lib/submissions'
import { parsePrice, validateSubmittedPrice } from '../lib/validation'

type Loaded = {
  productId: number
  product: Product | null // null = no Product with this id
  stores: Store[]
  scraped: Set<string> // Store ids that have an online price
  prices: ListingPrice[] // the newest price of each Listing of this Product
  failed: boolean
}

function AdminPrice() {
  const [params] = useSearchParams()
  const productId = Number(params.get('product'))
  const validId = Number.isInteger(productId) && productId > 0
  const today = localDate(new Date())

  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [reloadCount, setReloadCount] = useState(0) // +1 after saving, to show the new price
  const [storeId, setStoreId] = useState(params.get('store') ?? '')
  const [price, setPrice] = useState('')
  const [errors, setErrors] = useState<{ store?: string; price?: string }>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null) // name of the Store just saved

  useEffect(() => {
    if (!validId) return
    let cancelled = false // ignore the answer if the page changed meanwhile

    Promise.all([getProduct(productId), loadStores(), storesWithScrapedPrice(productId), loadPrices([productId])]).then(
      ([product, stores, scraped, prices]) => {
        if (!cancelled) setLoaded({ productId, product, stores, scraped, prices, failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ productId, product: null, stores: [], scraped: new Set(), prices: [], failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [productId, validId, reloadCount])

  const current = loaded?.productId === productId ? loaded : null

  // The price a Store shows today: like the compare screen, the cheapest of
  // its Listings. null = no price at this Store yet.
  function storePrice(id: string): { price: number; checkedAt: string } | null {
    let best: { price: number; checkedAt: string } | null = null
    for (const listing of current?.prices ?? []) {
      if (listing.storeId !== id) continue
      const { unitPrice } = priceToday(listing, today)
      if (!best || unitPrice < best.price) best = { price: unitPrice, checkedAt: listing.checkedAt }
    }
    return best
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!current?.product) return

    // Check everything first, and show every problem at once
    const found = {
      store: !storeId || current.scraped.has(storeId) ? 'Choose a store.' : undefined,
      price: validateSubmittedPrice(price) ?? undefined,
    }
    setErrors(found)
    if (found.store || found.price) return

    setSaving(true) // disables the button, so a double click saves only one
    setSaveError(null)
    setSavedAt(null)
    try {
      await setAdminPrice({ productId, storeId, price: parsePrice(price)! })
      setSavedAt(current.stores.find((store) => store.id === storeId)?.name ?? storeId)
      setPrice('') // ready for another Store
      setStoreId('')
      setReloadCount((count) => count + 1) // show the new price next to the Store
    } catch (error) {
      // The database explains what went wrong (e.g. the Store got an online price)
      setSaveError(error instanceof Error ? error.message : 'Couldn’t save the price. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <Link to="/search" className="text-sm font-semibold text-blue hover:underline">
          ← Back to search
        </Link>
        <h1 className="mt-2 text-2xl sm:text-3xl">Set a price</h1>
        <p className="mt-1 text-sm text-muted">
          For stores without an online price, such as Konzum. The price is shown to everyone right away. To correct a
          price, enter the right one: the newest price is shown.
        </p>
      </div>

      {!validId ? (
        <p role="alert" className="text-danger">
          No product chosen. Find a product in search and click “Set price”.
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

          {savedAt && (
            <div role="status" className="flex flex-col items-start gap-2 border border-line bg-surface p-4">
              <p className="font-semibold">Saved. The new price at {savedAt} is shown in comparisons now.</p>
              <Link to={`/compare?product=${productId}`} className="text-sm font-semibold text-blue hover:underline">
                Compare this product ›
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 font-medium">Store</legend>
              {current.stores.map((store) => {
                const hasOnlinePrice = current.scraped.has(store.id)
                const now = storePrice(store.id)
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
                    {/* a scraped price wins, so it cannot be set by hand */}
                    <span className="ml-auto text-right text-xs">
                      {hasOnlinePrice ? 'Has an online price' : now ? 'Now ' : 'No price yet'}
                      {!hasOnlinePrice && now && (
                        <>
                          <span className="font-price font-semibold">{now.price.toFixed(2)} KM</span>
                          {` · ${formatDate(now.checkedAt)}`}
                        </>
                      )}
                    </span>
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

            {saveError && (
              <p role="alert" className="text-danger">
                {saveError}
              </p>
            )}

            <Button type="submit" disabled={saving} className="self-start">
              {saving ? 'Saving…' : 'Save price'}
            </Button>
          </form>
        </>
      )}
    </div>
  )
}

// '2026-12-16' → "16 Dec 2026" (shown in UTC, so the day never moves)
function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default AdminPrice
