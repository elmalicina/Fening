// The comparison page (ticket 09). Two ways to open it:
//   /compare              the whole shopping list
//   /compare?product=123  one Product ("Compare this product")
// The page only loads the data and shows it; the rules (missing items,
// sales, ranking, "may be outdated") live in src/lib/compare.ts.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { buttonClass } from '../lib/buttonClass'
import {
  compareStores,
  OUTDATED_AFTER_DAYS,
  splitAcrossStores,
  type BreakdownLine,
  type CompareItem,
  type ListingPrice,
  type SplitSuggestion,
  type Store,
  type StoreBreakdown,
} from '../lib/compare'
import { loadPrices, loadStores, localDate } from '../lib/prices'
import { getProduct } from '../lib/products'
import { useGuestList } from '../lib/useGuestList'

type Loaded = {
  requestKey: string
  stores: Store[]
  prices: ListingPrice[]
  product: CompareItem | null // only for ?product=: the one item to compare
  failed: boolean
}

function Compare() {
  const [params] = useSearchParams()
  const productParam = params.get('product')
  const productId = productParam === null ? null : Number(productParam)
  const { items: listItems } = useGuestList()

  // Which Products to load prices for. As text, so the effect below only runs
  // again when the Products change (not on every render).
  const requestKey = productId !== null ? `product:${productId}` : listItems.map((item) => item.productId).join(',')
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    let cancelled = false // ignore the answer if the page changed meanwhile
    // A broken address like ?product=abc loads nothing and shows "not found"
    const validProduct = productId !== null && Number.isInteger(productId)
    const ids = productId !== null ? (validProduct ? [productId] : []) : requestKey.split(',').filter(Boolean).map(Number)

    Promise.all([
      loadStores(),
      loadPrices(ids),
      validProduct ? getProduct(productId) : Promise.resolve(null),
    ]).then(
      ([stores, prices, product]) => {
        if (cancelled) return
        setLoaded({
          requestKey,
          stores,
          prices,
          product: product ? { productId: product.id, name: product.name, quantity: 1 } : null,
          failed: false,
        })
      },
      () => {
        if (!cancelled) setLoaded({ requestKey, stores: [], prices: [], product: null, failed: true })
      },
    )

    return () => {
      cancelled = true
    }
  }, [requestKey, productId])

  const current = loaded?.requestKey === requestKey ? loaded : null
  const single = productId !== null
  const items: CompareItem[] = single
    ? current?.product
      ? [current.product]
      : []
    : listItems.map(({ productId, name, quantity }) => ({ productId, name, quantity }))

  const input = current
    ? { items, prices: current.prices, stores: current.stores, today: localDate(new Date()) }
    : null
  const results = input ? compareStores(input) : []
  // The split suggestion (ticket 10) is for a whole list; one product cannot be split.
  const split = input && !single ? splitAcrossStores(input) : null

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <Link to={single ? '/search' : '/list'} className="text-sm font-semibold text-blue hover:underline">
          ← {single ? 'Back to search' : 'Back to my list'}
        </Link>
        <h1 className="mt-2 text-2xl sm:text-3xl">
          {single ? `Compare: ${current?.product?.name ?? 'product'}` : 'Compare stores'}
        </h1>
        {!single && items.length > 0 && (
          <p className="mt-1 text-sm text-muted">
            {items.length === 1 ? '1 product' : `${items.length} products`} from your list
          </p>
        )}
      </div>

      {!single && listItems.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-xl border border-line bg-surface p-6">
          <p role="status">Your list is empty, so there is nothing to compare.</p>
          <Link to="/search" className={buttonClass('primary')}>
            Search products
          </Link>
        </div>
      ) : !current ? (
        <p role="status" className="text-muted">
          Loading prices…
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          Couldn’t load prices. Try again later.
        </p>
      ) : single && !current.product ? (
        <p role="alert" className="text-danger">
          This product was not found.
        </p>
      ) : (
        <>
          <ol className="flex flex-col gap-3">
            {results.map((breakdown, index) => (
              <li key={breakdown.store.id}>
                <StoreCard breakdown={breakdown} openAtStart={index === 0} />
              </li>
            ))}
          </ol>
          {split && <SplitCard split={split} />}
          <p className="text-sm text-muted">
            Missing items are never counted as free, so a store with missing items is listed after the
            complete ones. Prices checked more than {OUTDATED_AFTER_DAYS} days ago may be outdated.
          </p>
        </>
      )}
    </div>
  )
}

// One Store: name, total and status at the top; the items open on a click.
function StoreCard({ breakdown, openAtStart }: { breakdown: StoreBreakdown; openAtStart: boolean }) {
  const { store, lines, missing, total, complete, cheapest, verifiedAt } = breakdown
  const hasPrices = lines.length > 0

  return (
    // complete Stores: solid border (navy for the cheapest); incomplete: dashed
    <details
      open={openAtStart}
      className={`group rounded-xl bg-surface ${
        cheapest ? 'border-2 border-navy' : complete ? 'border border-line' : 'border border-dashed border-line-strong'
      }`}
    >
      <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-3 px-4 py-3">
        <span>
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-heading text-lg font-semibold">{store.name}</span>
            {cheapest && (
              <span className="rounded-md bg-navy px-2 py-0.5 text-xs font-semibold text-white">Cheapest</span>
            )}
          </span>
          <span className={`block text-sm ${complete ? 'text-muted' : 'text-warning'}`}>
            {!hasPrices
              ? 'No prices yet'
              : complete
                ? 'All items available'
                : `${missing.length} ${missing.length === 1 ? 'item' : 'items'} missing`}
          </span>
        </span>
        <span className="flex items-center gap-3">
          {hasPrices && <span className="font-price text-xl font-semibold">{formatKM(total)}</span>}
          <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
            ▾
          </span>
        </span>
      </summary>

      <div className="border-t border-line px-4 py-3">
        {hasPrices && (
          <ul className="divide-y divide-line">
            {lines.map((line) => (
              <LineRow key={line.productId} line={line} />
            ))}
          </ul>
        )}

        {missing.length > 0 && (
          <div className={hasPrices ? 'mt-3 border-t border-line pt-3' : ''}>
            <p className="text-sm font-semibold text-warning">Not available at {store.name}:</p>
            <ul className="mt-1 list-inside list-disc text-sm text-muted">
              {missing.map((item) => (
                <li key={item.productId}>{item.name}</li>
              ))}
            </ul>
          </div>
        )}

        {/* the oldest date of this Store's prices: no price here is older */}
        {verifiedAt && <p className="mt-3 text-xs text-muted">Last verified: {formatDate(verifiedAt)}</p>}
      </div>
    </details>
  )
}

// The split suggestion: how much buying each item at its cheapest Store saves,
// and what to buy where. Only shown when splitting really saves something.
function SplitCard({ split }: { split: SplitSuggestion }) {
  return (
    <section aria-labelledby="split-title" className="rounded-xl border-2 border-blue bg-surface">
      <div className="px-4 py-3">
        <h2 id="split-title" className="font-heading text-lg font-semibold">
          {split.saving === null ? 'Split across stores' : 'Save more by splitting'}
        </h2>
        {split.saving !== null && (
          <p className="mt-1 font-price text-2xl font-semibold text-blue">Save {formatKM(split.saving)}</p>
        )}
        {split.saving === null && (
          <p className="mt-1 text-sm text-muted">
            No single store has all your items. Buying at these stores gets you everything that is for sale.
          </p>
        )}
        <dl className="mt-3 flex flex-col gap-1">
          {split.baseStore && split.baseTotal !== null && (
            <div className="flex items-baseline justify-between gap-3 text-muted">
              <dt>
                Buying at {split.baseStore.name}
                <span className="block text-xs">the cheapest single store</span>
              </dt>
              <dd className="font-price text-lg">{formatKM(split.baseTotal)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-3">
            <dt className="font-heading text-lg font-semibold">Splitting across stores</dt>
            <dd className="font-price text-xl font-bold text-navy">{formatKM(split.total)}</dd>
          </div>
        </dl>
      </div>

      <ul className="divide-y divide-line border-t border-line">
        {split.stores.map(({ store, lines, subtotal }) => (
          <li key={store.id} className="px-4 py-3">
            <p className="flex items-baseline justify-between gap-3 rounded-lg bg-page px-3 py-2">
              <span className="font-heading font-semibold">Buy at {store.name}</span>
              <span className="font-price font-semibold text-blue">{formatKM(subtotal)}</span>
            </p>
            <ul className="divide-y divide-line">
              {lines.map((line) => (
                <LineRow key={line.productId} line={line} />
              ))}
            </ul>
          </li>
        ))}
      </ul>

      {split.unavailable.length > 0 && (
        <div className="border-t border-line px-4 py-3">
          <p className="text-sm font-semibold text-warning">Not sold by any store (not counted):</p>
          <ul className="mt-1 list-inside list-disc text-sm text-muted">
            {split.unavailable.map((item) => (
              <li key={item.productId}>{item.name}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function LineRow({ line }: { line: BreakdownLine }) {
  return (
    <li className="flex items-start justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="font-medium">{line.name}</p>
        <p className="font-price text-sm text-muted">
          {line.quantity} × {formatKM(line.unitPrice)}
        </p>
        <p className="flex flex-wrap gap-x-3 text-xs">
          {line.onSale && <span className="font-semibold text-blue">Sale price</span>}
          {line.inStock === false && <span className="text-muted">Out of stock online</span>}
          {line.outdated && (
            <span className="text-warning">May be outdated ({line.ageDays} days old)</span>
          )}
        </p>
      </div>
      <span className="font-price font-semibold whitespace-nowrap">{formatKM(line.subtotal)}</span>
    </li>
  )
}

// 3.3 → "3.30 KM"
function formatKM(km: number): string {
  return `${km.toFixed(2)} KM`
}

// '2026-12-11' → "11 Dec 2026". timeZone UTC: the date string is read as UTC
// midnight, so showing it in UTC never moves it to the day before.
function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default Compare
