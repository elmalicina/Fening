import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { priceToday, type ListingPrice, type Store } from '../lib/compare'
import { loadPrices, loadStores, localDate } from '../lib/prices'
import { useT } from '../lib/language'
import { getProduct, type Product } from '../lib/products'
import { formatDate } from '../lib/translate'
import { setAdminPrice, storesWithScrapedPrice } from '../lib/submissions'
import { parsePrice, validateSubmittedPrice } from '../lib/validation'

type Loaded = {
  productId: number
  product: Product | null
  stores: Store[]
  scraped: Set<string>
  prices: ListingPrice[]
  failed: boolean
}

function AdminPrice() {
  const [params] = useSearchParams()
  const productId = Number(params.get('product'))
  const validId = Number.isInteger(productId) && productId > 0
  const today = localDate(new Date())

  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [reloadCount, setReloadCount] = useState(0)
  const [storeId, setStoreId] = useState(params.get('store') ?? '')
  const [price, setPrice] = useState('')
  const [errors, setErrors] = useState<{ store?: string; price?: string }>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const { language, t } = useT()

  useEffect(() => {
    if (!validId) return
    let cancelled = false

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

    const found = {
      store: !storeId || current.scraped.has(storeId) ? t('submit.chooseStore') : undefined,
      price: validateSubmittedPrice(price, language) ?? undefined,
    }
    setErrors(found)
    if (found.store || found.price) return

    setSaving(true)
    setSaveError(null)
    setSavedAt(null)
    try {
      await setAdminPrice({ productId, storeId, price: parsePrice(price)! })
      setSavedAt(current.stores.find((store) => store.id === storeId)?.name ?? storeId)
      setPrice('')
      setStoreId('')
      setReloadCount((count) => count + 1)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('adminPrice.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <Link to="/search" className="text-sm font-semibold text-blue hover:underline">
          {t('submit.back')}
        </Link>
        <h1 className="mt-2 text-2xl sm:text-3xl">{t('adminPrice.title')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('adminPrice.intro')}
        </p>
      </div>

      {!validId ? (
        <p role="alert" className="text-danger">
          {t('adminPrice.noProduct')}
        </p>
      ) : !current ? (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          {t('submit.productLoadFailed')}
        </p>
      ) : !current.product ? (
        <p role="alert" className="text-danger">
          {t('compare.productNotFound')}
        </p>
      ) : (
        <>
          <div className="border border-line bg-surface p-5">
            <p className="font-heading text-lg font-semibold">{current.product.name}</p>
            <p className="text-sm text-muted">
              {[current.product.brand, current.product.size_label].filter(Boolean).join(' · ')}
            </p>
          </div>

          {savedAt && (
            <div role="status" className="flex flex-col items-start gap-2 border border-line bg-surface p-5">
              <p className="font-semibold">{t('adminPrice.saved', { store: savedAt })}</p>
              <Link to={`/compare?product=${productId}`} className="text-sm font-semibold text-blue hover:underline">
                {t('adminPrice.compare')}
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 font-medium">{t('submit.store')}</legend>
              {current.stores.map((store) => {
                const hasOnlinePrice = current.scraped.has(store.id)
                const now = storePrice(store.id)
                return (
                  <label
                    key={store.id}
                    className={`flex min-h-12 items-center gap-3 border px-4 ${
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
                    <span className="ml-auto text-right text-xs">
                      {hasOnlinePrice ? t('submit.hasOnline') : now ? t('adminPrice.now') : t('compare.noPrices')}
                      {!hasOnlinePrice && now && (
                        <>
                          <span className="font-price font-semibold">{now.price.toFixed(2)} KM</span>
                          {` · ${formatDate(now.checkedAt, language)}`}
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
              label={t('submit.price')}
              inputMode="decimal"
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
              {saving ? t('common.saving') : t('adminPrice.save')}
            </Button>
          </form>
        </>
      )}
    </div>
  )
}

export default AdminPrice
