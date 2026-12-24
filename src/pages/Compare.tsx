// The comparison page (ticket 09). Three ways to open it:
//   /compare              the Guest list (the temporary list in this tab)
//   /compare?list=45      a User's saved named list (ticket 11)
//   /compare?product=123  one Product ("Compare this product")
// The page only loads the data and shows it; the rules (missing items,
// sales, ranking, "may be outdated") live in src/lib/compare.ts.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Mascot from '../components/Mascot'
import { buttonClass } from '../lib/buttonClass'
import { useT } from '../lib/language'
import { dateLocale, type Language } from '../lib/translate'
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
import { getList, loadListItems } from '../lib/namedLists'
import { loadPrices, loadStores, localDate } from '../lib/prices'
import { getProduct } from '../lib/products'
import { useGuestList } from '../lib/useGuestList'
import { useRole } from '../lib/useRole'
import { useSession } from '../lib/useSession'
import { showListName } from '../lib/listNames'

type Loaded = {
  requestKey: string
  stores: Store[]
  prices: ListingPrice[]
  product: CompareItem | null // only for ?product=: the one item to compare
  savedList: { name: string; items: CompareItem[] } | null // only for ?list=: null = not found
  failed: boolean
}

function Compare() {
  const [params] = useSearchParams()
  const productParam = params.get('product')
  const productId = productParam === null ? null : Number(productParam)
  const listParam = params.get('list')
  const savedListId = productId === null && listParam !== null ? Number(listParam) : null
  const { items: listItems } = useGuestList()
  const session = useSession() // a saved list needs a logged-in User
  const userId = session?.user.id
  const isAdmin = useRole() === 'admin' // ticket 16: Admins set missing prices directly
  const { language, t, tCount } = useT()

  // Which Products to load prices for. As text, so the effect below only runs
  // again when the Products change (not on every render).
  const requestKey =
    productId !== null
      ? `product:${productId}`
      : savedListId !== null
        ? `list:${savedListId}`
        : listItems.map((item) => item.productId).join(',')
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    // Guests cannot read saved lists (RLS); the page asks them to log in instead.
    if (savedListId !== null && !userId) return
    let cancelled = false // ignore the answer if the page changed meanwhile

    async function load(): Promise<Loaded> {
      // A broken address like ?product=abc or ?list=abc loads nothing and shows "not found"
      if (savedListId !== null) {
        const [list, items] = Number.isInteger(savedListId)
          ? await Promise.all([getList(savedListId), loadListItems(savedListId, language)])
          : [null, []]
        const [stores, prices] = await Promise.all([
          loadStores(),
          loadPrices(items.map((item) => item.productId)),
        ])
        return {
          requestKey,
          stores,
          prices,
          product: null,
          savedList: list
            ? { name: showListName(list.name, language), items: items.map(({ productId, name, quantity }) => ({ productId, name, quantity })) }
            : null,
          failed: false,
        }
      }

      const validProduct = productId !== null && Number.isInteger(productId)
      const ids =
        productId !== null ? (validProduct ? [productId] : []) : requestKey.split(',').filter(Boolean).map(Number)
      const [stores, prices, product] = await Promise.all([
        loadStores(),
        loadPrices(ids),
        validProduct ? getProduct(productId) : Promise.resolve(null),
      ])
      return {
        requestKey,
        stores,
        prices,
        product: product ? { productId: product.id, name: product.name, quantity: 1 } : null,
        savedList: null,
        failed: false,
      }
    }

    load().then(
      (result) => {
        if (!cancelled) setLoaded(result)
      },
      () => {
        if (!cancelled)
          setLoaded({ requestKey, stores: [], prices: [], product: null, savedList: null, failed: true })
      },
    )

    return () => {
      cancelled = true
    }
  }, [requestKey, productId, savedListId, userId, language])

  const current = loaded?.requestKey === requestKey ? loaded : null
  const single = productId !== null
  const saved = savedListId !== null
  const items: CompareItem[] = single
    ? current?.product
      ? [current.product]
      : []
    : saved
      ? (current?.savedList?.items ?? [])
      : listItems.map(({ productId, name, quantity }) => ({ productId, name, quantity }))

  // Where "← Back" goes, and what the title says
  const back = single
    ? { to: '/search', label: t('compare.backSearch') }
    : saved
      ? { to: `/lists/${savedListId}`, label: t('compare.backList') }
      : { to: '/list', label: t('compare.backMyList') }
  const title = single
    ? t('compare.titleOf', { name: current?.product?.name ?? t('compare.product') })
    : saved
      ? t('compare.titleOf', { name: current?.savedList?.name ?? t('compare.list') })
      : t('list.compare')

  const input = current
    ? { items, prices: current.prices, stores: current.stores, today: localDate(new Date()) }
    : null
  const results = input ? compareStores(input) : []
  // The split suggestion (ticket 10) is for a whole list; one product cannot be split.
  const split = input && !single ? splitAcrossStores(input) : null
  // The highest total among complete Stores: the longest price bar.
  // Incomplete Stores get no bar, because their total leaves items out.
  const maxTotal = Math.max(0, ...results.filter((r) => r.complete && r.lines.length > 0).map((r) => r.total))

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <Link to={back.to} className="text-sm font-semibold text-blue hover:underline">
          ← {back.label}
        </Link>
        <h1 className="mt-2 text-2xl break-words sm:text-3xl">{title}</h1>
        {!single && items.length > 0 && (
          <p className="mt-1 text-sm text-muted">
            {t('compare.fromList', { products: tCount('home.productCount', items.length) })}
          </p>
        )}
      </div>

      {saved && session === null ? (
        <div className="flex flex-col items-start gap-4 border border-line bg-surface p-5">
          <p>{t('compare.logInSaved')}</p>
          <Link to="/login" className={buttonClass('primary')}>
            {t('common.logIn')}
          </Link>
        </div>
      ) : !single && !saved && listItems.length === 0 ? (
        <EmptyList />
      ) : !current ? (
        <p role="status" className="text-muted">
          {t('compare.loading')}
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          {t('compare.loadFailed')}
        </p>
      ) : single && !current.product ? (
        <p role="alert" className="text-danger">
          {t('compare.productNotFound')}
        </p>
      ) : saved && !current.savedList ? (
        // also someone else's list: RLS hides it completely
        <p role="alert" className="text-danger">
          {t('list.notFound')}
        </p>
      ) : saved && items.length === 0 ? (
        <EmptyList />
      ) : (
        <>
          <ol className="flex flex-col gap-3">
            {results.map((breakdown, index) => (
              // each Store slides in a little after the one above it
              <li key={breakdown.store.id} className="animate-rise" style={{ animationDelay: `${index * 80}ms` }}>
                <StoreCard breakdown={breakdown} openAtStart={index === 0} maxTotal={maxTotal} canSubmit={!!session} isAdmin={isAdmin} />
              </li>
            ))}
          </ol>
          {split && <SplitCard split={split} />}
          <p className="text-sm text-muted">
            {t('compare.note', { days: OUTDATED_AFTER_DAYS })}
          </p>
        </>
      )}
    </div>
  )
}

function EmptyList() {
  const { t } = useT()
  return (
    <div>
      <Mascot pose="list" className="ml-6 h-28" />
      <div className="flex flex-col items-start gap-4 border border-line bg-surface p-5">
        <p role="status">{t('compare.empty')}</p>
        <Link to="/search" className={buttonClass('primary')}>
          {t('list.searchProducts')}
        </Link>
      </div>
    </div>
  )
}

// One Store: name, total and status at the top; the items open on a click.
function StoreCard({
  breakdown,
  openAtStart,
  maxTotal,
  canSubmit,
  isAdmin,
}: {
  breakdown: StoreBreakdown
  openAtStart: boolean
  maxTotal: number
  canSubmit: boolean // logged in: missing items get a "Submit a price" link (ticket 14)
  isAdmin: boolean // Admins get a "Set price" link instead (ticket 16)
}) {
  const { store, lines, missing, total, complete, cheapest, verifiedAt } = breakdown
  const { language, t, tCount } = useT()
  const hasPrices = lines.length > 0
  // bar length: this total compared to the most expensive complete Store
  const barWidth = complete && hasPrices && maxTotal > 0 ? `${(total / maxTotal) * 100}%` : null

  return (
    // the cheapest Store: a border in the "best price" colour and its own background;
    // other complete Stores: grey border; incomplete Stores: dashed
    <details
      open={openAtStart}
      className={`group ${
        cheapest
          ? 'border-2 border-best bg-blue-wash'
          : complete
            ? 'border border-line bg-surface'
            : 'border border-dashed border-line-strong bg-surface'
      }`}
    >
      <summary className="flex min-h-16 cursor-pointer flex-col gap-3 p-5">
        <span className="flex items-center justify-between gap-3">
          <span>
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-heading text-lg font-semibold">{store.name}</span>
              {cheapest && (
                <span className="rounded-full bg-best px-2 py-0.5 text-xs font-bold tracking-wide text-on-blue uppercase">{t('compare.cheapest')}</span>
              )}
            </span>
            <span className={`block text-sm ${complete ? 'text-muted' : 'text-warning'}`}>
              {!hasPrices
                ? t('compare.noPrices')
                : complete
                  ? t('compare.allAvailable')
                  : tCount('compare.missing', missing.length)}
            </span>
          </span>
          <span className="flex items-center gap-3">
            {hasPrices && (
              <span className={`font-price text-xl font-bold ${cheapest ? 'text-best' : ''}`}>{formatKM(total)}</span>
            )}
            <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
              ▾
            </span>
          </span>
        </span>
        {/* the price bar: a picture of the total, the number above says the same */}
        {barWidth && (
          <span aria-hidden="true" className={`block h-2 overflow-hidden rounded-full ${cheapest ? 'bg-best/15' : 'bg-line'}`}>
            <span
              className={`block h-full origin-left animate-grow ${cheapest ? 'bg-best' : 'bg-line-strong'}`}
              style={{ width: barWidth }}
            />
          </span>
        )}
      </summary>

      <div className="border-t border-line p-5">
        {hasPrices && (
          <ul className="divide-y divide-line">
            {lines.map((line) => (
              <LineRow key={line.productId} line={line} />
            ))}
          </ul>
        )}

        {missing.length > 0 && (
          <div className={hasPrices ? 'mt-3 border-t border-line pt-3' : ''}>
            <p className="text-sm font-semibold text-warning">{t('compare.notAt', { store: store.name })}</p>
            <ul className="mt-1 list-inside list-disc text-sm text-muted">
              {missing.map((item) => (
                <li key={item.productId}>
                  {item.name}
                  {isAdmin ? (
                    <>
                      {' · '}
                      <Link
                        to={`/admin/price?product=${item.productId}&store=${store.id}`}
                        className="font-semibold text-blue hover:underline"
                      >
                        {t('compare.setPrice')}
                      </Link>
                    </>
                  ) : (
                    canSubmit && (
                      <>
                        {' · '}
                        <Link
                          to={`/submit?product=${item.productId}&store=${store.id}`}
                          className="font-semibold text-blue hover:underline"
                        >
                          {t('compare.submitIt')}
                        </Link>
                      </>
                    )
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* the oldest date of this Store's prices: no price here is older */}
        {verifiedAt && <p className="mt-3 text-xs text-muted">{t('compare.verified', { date: formatDate(verifiedAt, language) })}</p>}
      </div>
    </details>
  )
}

// The split suggestion: how much buying each item at its cheapest Store saves,
// and what to buy where. Only shown when splitting really saves something.
function SplitCard({ split }: { split: SplitSuggestion }) {
  const { t } = useT()
  return (
    <section aria-labelledby="split-title" className="animate-rise border-2 border-blue bg-surface [animation-delay:200ms]">
      <div className="p-5">
        <h2 id="split-title" className="font-heading text-lg font-semibold">
          {split.saving === null ? t('compare.splitTitle') : t('compare.saveMore')}
        </h2>
        {split.saving !== null && (
          <p className="mt-1 font-price text-2xl font-semibold text-blue">{t('compare.save', { amount: formatKM(split.saving) })}</p>
        )}
        {split.saving === null && (
          <p className="mt-1 text-sm text-muted">
            {t('compare.noSingle')}
          </p>
        )}
        <dl className="mt-3 flex flex-col gap-1">
          {split.baseStore && split.baseTotal !== null && (
            <div className="flex items-baseline justify-between gap-3 text-muted">
              <dt>
                {t('compare.buyingAt', { store: split.baseStore.name })}
                <span className="block text-xs">{t('compare.cheapestSingle')}</span>
              </dt>
              <dd className="font-price text-lg">{formatKM(split.baseTotal)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-3">
            <dt className="font-heading text-lg font-semibold">{t('compare.splitting')}</dt>
            <dd className="font-price text-xl font-bold text-navy">{formatKM(split.total)}</dd>
          </div>
        </dl>
      </div>

      <ul className="divide-y divide-line border-t border-line">
        {split.stores.map(({ store, lines, subtotal }) => (
          <li key={store.id} className="p-5">
            <p className="flex items-baseline justify-between gap-3 bg-page p-3">
              <span className="font-heading font-semibold">{t('compare.buyAt', { store: store.name })}</span>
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
        <div className="border-t border-line p-5">
          <p className="text-sm font-semibold text-warning">{t('compare.notSold')}</p>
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
  const { t, tCount } = useT()
  return (
    <li className="flex items-start justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="font-medium">{line.name}</p>
        <p className="font-price text-sm text-muted">
          {line.quantity} × {formatKM(line.unitPrice)}
        </p>
        <p className="flex flex-wrap gap-x-3 text-xs">
          {line.onSale && <span className="font-semibold text-blue">{t('compare.sale')}</span>}
          {line.inStock === false && <span className="text-muted">{t('compare.outOfStock')}</span>}
          {line.outdated && (
            <span className="text-warning">{tCount('compare.outdated', line.ageDays)}</span>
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
function formatDate(date: string, language: Language): string {
  return new Date(date).toLocaleDateString(dateLocale(language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default Compare
