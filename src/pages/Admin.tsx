import { useEffect, useState } from 'react'
import { categoryName } from '../lib/categories'
import type { MessageKey } from '../i18n/bs'
import { useT } from '../lib/language'
import { formatDate } from '../lib/translate'
import Button from '../components/Button'
import MatchReview from '../components/MatchReview'
import BrandSpellings from '../components/BrandSpellings'
import MissingBrands from '../components/MissingBrands'
import ProductBarcodes from '../components/ProductBarcodes'
import ReceiptPhoto from '../components/ReceiptPhoto'
import StatusBadge from '../components/StatusBadge'
import { compareStores, type ListingPrice, type Store } from '../lib/compare'
import { loadPrices, loadStores, localDate } from '../lib/prices'
import { rankLikelyProducts, type CandidateProduct } from '../lib/likelyProducts'
import LinkProductSearch from '../components/LinkProductSearch'
import { groupByReceipt, priceWarning } from '../lib/review'
import {
  deleteFinishedReceiptPhotos,
  loadAllSubmissions,
  loadLinkCandidates,
  loadPendingSubmissions,
  reviewNewProduct,
  reviewSubmission,
  type AdminSubmission,
  type PendingSubmission,
  type SubmissionStatus,
} from '../lib/submissions'
import { useSession } from '../lib/useSession'

type Loaded = {
  submissions: PendingSubmission[]
  stores: Store[]
  prices: ListingPrice[]
  failed: boolean
}

function Admin() {
  const [tab, setTab] = useState<'waiting' | 'history' | 'matches' | 'brands' | 'spellings' | 'barcodes'>('waiting')
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [errors, setErrors] = useState<Record<number, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const { language, t, tCount } = useT()

  useEffect(() => {
    let cancelled = false

    async function load() {
      const submissions = await loadPendingSubmissions()
      const productIds = [...new Set(submissions.flatMap((s) => (s.productId === null ? [] : [s.productId])))]
      const [stores, prices] = await Promise.all([loadStores(), loadPrices(productIds)])
      return { submissions, stores, prices, failed: false }
    }

    load().then(
      (result) => {
        if (!cancelled) setLoaded(result)
      },
      () => {
        if (!cancelled) setLoaded({ submissions: [], stores: [], prices: [], failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    deleteFinishedReceiptPhotos().catch(() => {})
  }, [])

  function decide(submission: PendingSubmission, approve: boolean) {
    return runDecision(
      submission,
      () => reviewSubmission(submission.id, approve),
      approve
        ? t('admin.approved', { product: submission.productName, store: submission.storeName, price: formatKM(submission.price) })
        : t('admin.rejected', { product: submission.productName, store: submission.storeName }),
    )
  }

  function decideNew(submission: PendingSubmission, choice: NewProductChoice) {
    if (choice.kind === 'reject') return decide(submission, false)
    const linkTo = choice.kind === 'link' ? choice.product.id : null
    return runDecision(
      submission,
      async () => {
        await reviewNewProduct(submission.id, linkTo)
      },
      choice.kind === 'link'
        ? t('admin.linked', { product: choice.product.name, store: submission.storeName, price: formatKM(submission.price) })
        : t('admin.created', { product: submission.productName, store: submission.storeName, price: formatKM(submission.price) }),
    )
  }

  async function runDecision(submission: PendingSubmission, work: () => Promise<void>, success: string) {
    setBusyId(submission.id)
    setMessage(null)
    setErrors((current) => {
      const next = { ...current }
      delete next[submission.id]
      return next
    })
    try {
      await work()
      setLoaded((current) =>
        current && { ...current, submissions: current.submissions.filter((s) => s.id !== submission.id) },
      )
      setMessage(success)
      if (submission.receipt) await cleanUpPhoto(submission.receipt.id, success)
    } catch (error) {
      setErrors((current) => ({ ...current, [submission.id]: (error as Error).message }))
    } finally {
      setBusyId(null)
    }
  }

  async function cleanUpPhoto(receiptId: number, success: string) {
    try {
      const finished = await deleteFinishedReceiptPhotos()
      if (finished.includes(receiptId))
        setMessage(t('admin.lastItem', { message: success }))
    } catch {
      setMessage(t('admin.photoCheckFailed', { message: success }))
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">{t('admin.title')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('admin.intro')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-x-2 border-b border-line sm:flex sm:gap-2">
        {(['waiting', 'history', 'matches', 'brands', 'spellings', 'barcodes'] as const).map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            aria-pressed={tab === name}
            className="-mb-px min-h-11 rounded-none border-b-2 border-transparent px-1 text-sm font-semibold text-muted aria-pressed:border-navy aria-pressed:text-navy sm:px-3 sm:text-base"
          >
            {t(`admin.tab.${name}`)}
            {name === 'waiting' && loaded && !loaded.failed && ` (${loaded.submissions.length})`}
          </button>
        ))}
      </div>

      {message && tab !== 'matches' && tab !== 'brands' && tab !== 'spellings' && tab !== 'barcodes' && (
        <p role="status" className="border border-line bg-surface p-5">
          {message}
        </p>
      )}

      {tab === 'barcodes' ? (
        <ProductBarcodes />
      ) : tab === 'spellings' ? (
        <BrandSpellings />
      ) : tab === 'brands' ? (
        <MissingBrands />
      ) : tab === 'matches' ? (
        <MatchReview />
      ) : tab === 'history' ? (
        <SubmissionHistory />
      ) : !loaded ? (
        <p role="status" className="text-muted">
          {t('admin.loading')}
        </p>
      ) : loaded.failed ? (
        <p role="alert" className="text-danger">
          {t('admin.loadFailed')}
        </p>
      ) : loaded.submissions.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-5">
          {t('admin.none')}
        </p>
      ) : (
        <>
          <h2 className="text-lg">
            {tCount('admin.waiting', loaded.submissions.length)}
          </h2>
          <ul className="flex flex-col gap-3">
            {groupByReceipt(loaded.submissions).map(({ receipt, submissions }) => {
              const cards = submissions.map((submission) => (
                <li key={submission.id}>
                  {submission.newProduct ? (
                    <NewProductCard
                      submission={submission}
                      busy={busyId === submission.id}
                      error={errors[submission.id]}
                      onDecide={(choice) => decideNew(submission, choice)}
                    />
                  ) : (
                    <SubmissionCard
                      submission={submission}
                      stores={loaded.stores}
                      prices={loaded.prices}
                      busy={busyId === submission.id}
                      error={errors[submission.id]}
                      onDecide={(approve) => decide(submission, approve)}
                    />
                  )}
                </li>
              ))
              if (!receipt) return cards
              return (
                <li key={`receipt-${receipt.id}`}>
                  <section className="flex flex-col gap-3 border border-line-strong bg-page p-3">
                    <h3 className="text-base">
                      {t('admin.receipt', {
                        store: submissions[0].storeName,
                        date: formatDate(submissions[0].seenOn, language),
                        items: tCount('admin.items', submissions.length),
                      })}
                    </h3>
                    <ReceiptPhoto path={receipt.photoPath} />
                    <ul className="flex flex-col gap-3">{cards}</ul>
                  </section>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

type HistoryFilter = 'all' | SubmissionStatus

const FILTERS: { value: HistoryFilter; label: MessageKey }[] = [
  { value: 'all', label: 'admin.filter.all' },
  { value: 'approved', label: 'status.approved' },
  { value: 'rejected', label: 'status.rejected' },
  { value: 'pending', label: 'admin.filter.pending' },
]

function SubmissionHistory() {
  const session = useSession()
  const me = session?.user.id
  const [loaded, setLoaded] = useState<{ submissions: AdminSubmission[]; failed: boolean } | null>(null)
  const [filter, setFilter] = useState<HistoryFilter>('all')
  const { language, t } = useT()

  useEffect(() => {
    let cancelled = false
    loadAllSubmissions().then(
      (submissions) => {
        if (!cancelled) setLoaded({ submissions, failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ submissions: [], failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  if (!loaded)
    return (
      <p role="status" className="text-muted">
        {t('admin.historyLoading')}
      </p>
    )
  if (loaded.failed)
    return (
      <p role="alert" className="text-danger">
        {t('admin.historyFailed')}
      </p>
    )

  const shown = loaded.submissions.filter((s) => filter === 'all' || s.status === filter)

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label={t('admin.filterLabel')}>
        <ul className="flex flex-wrap gap-2">
          {FILTERS.map(({ value, label }) => {
            const count = loaded.submissions.filter((s) => value === 'all' || s.status === value).length
            return (
              <li key={value}>
                <button
                  type="button"
                  onClick={() => setFilter(value)}
                  aria-pressed={filter === value}
                  className="min-h-10 border border-line bg-surface px-3 text-sm font-medium aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-surface"
                >
                  {t(label)} ({count})
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {shown.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-5">
          {loaded.submissions.length === 0 ? t('admin.noneSubmitted') : t('admin.noneWithStatus')}
        </p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-surface">
          {shown.map((submission) => (
            <li key={submission.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="font-medium break-words">{submission.productName}</p>
                <p className="text-sm text-muted">
                  {[submission.productDetails, submission.storeName, submission.newProduct && t('mySubmissions.isNew')]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p className="text-xs text-muted">
                  {t('admin.seenSent', {
                    seen: formatDate(submission.seenOn, language),
                    sent: formatDate(submission.createdAt.slice(0, 10), language),
                  })}
                  {submission.userId === me && t('admin.byYou')}
                  {submission.reviewedAt &&
                    ` · ${t(`status.${submission.status}`)} ${formatDate(submission.reviewedAt.slice(0, 10), language)}${
                      submission.reviewedBy === me ? t('admin.byYou') : ''
                    }`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-price font-semibold">{formatKM(submission.price)}</span>
                <StatusBadge status={submission.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function SubmissionCard({
  submission,
  stores,
  prices,
  busy,
  error,
  onDecide,
}: {
  submission: PendingSubmission
  stores: Store[]
  prices: ListingPrice[]
  busy: boolean
  error: string | undefined
  onDecide: (approve: boolean) => void
}) {
  const { language, t, tCount } = useT()
  const others = compareStores({
    items: [{ productId: submission.productId ?? 0, name: submission.productName, quantity: 1 }],
    prices,
    stores: stores.filter((store) => store.id !== submission.storeId),
    today: localDate(new Date()),
  }).flatMap((breakdown) => breakdown.lines.map((line) => ({ store: breakdown.store, line })))

  const warning = priceWarning(
    submission.price,
    others.map((other) => other.line.unitPrice),
  )

  return (
    <article className="flex flex-col gap-4 border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-heading text-lg font-semibold break-words">{submission.productName}</p>
          {submission.productDetails && <p className="text-sm text-muted">{submission.productDetails}</p>}
          <p className="mt-1 text-sm">
            <span className="font-semibold">{submission.storeName}</span> ·{' '}
            {t('admin.seenSentShort', {
              seen: formatDate(submission.seenOn, language),
              sent: formatDate(submission.createdAt.slice(0, 10), language),
            })}
          </p>
          <ReceiptLineNote submission={submission} />
        </div>
        <span className="font-price text-2xl font-semibold">{formatKM(submission.price)}</span>
      </div>

      {warning && (
        <p role="alert" className="text-sm font-semibold text-warning">
          {warning === 'much-higher'
            ? t('admin.muchHigher')
            : t('admin.muchLower')}
        </p>
      )}

      <div>
        <p className="text-sm font-medium">{t('admin.otherPrices')}</p>
        {others.length === 0 ? (
          <p className="text-sm text-muted">{t('admin.noOther')}</p>
        ) : (
          <ul className="mt-1 divide-y divide-line border-t border-line text-sm">
            {others.map(({ store, line }) => (
              <li key={store.id} className="flex justify-between gap-3 py-1.5">
                <span>
                  {store.name}
                  {line.onSale && <span className="ml-2 text-xs font-semibold text-blue">{t('admin.sale')}</span>}
                  {line.outdated && <span className="ml-2 text-xs text-warning">{tCount('admin.daysOld', line.ageDays)}</span>}
                </span>
                <span className="font-price">{formatKM(line.unitPrice)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => onDecide(true)} disabled={busy}>
          {busy ? t('common.saving') : t('admin.approve')}
        </Button>
        <Button variant="secondary" type="button" onClick={() => onDecide(false)} disabled={busy}>
          {t('admin.reject')}
        </Button>
      </div>
    </article>
  )
}

type NewProductChoice =
  | { kind: 'link'; product: CandidateProduct }
  | { kind: 'create' }
  | { kind: 'reject' }

function NewProductCard({
  submission,
  busy,
  error,
  onDecide,
}: {
  submission: PendingSubmission
  busy: boolean
  error: string | undefined
  onDecide: (choice: NewProductChoice) => void
}) {
  const product = submission.newProduct!
  const { language, t } = useT()
  const [likely, setLikely] = useState<{ products: CandidateProduct[]; failed: boolean } | null>(null)

  useEffect(() => {
    let cancelled = false
    loadLinkCandidates(product).then(
      (candidates) => {
        if (!cancelled) setLikely({ products: rankLikelyProducts(product, candidates), failed: false })
      },
      () => {
        if (!cancelled) setLikely({ products: [], failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [product])

  return (
    <article className="flex flex-col gap-4 border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-blue uppercase">{t('admin.newProduct')}</p>
          <p className="font-heading text-lg font-semibold break-words">{product.name}</p>
          <p className="text-sm text-muted">
            {[product.brand, product.sizeLabel, categoryName(product.category, language)].join(' · ')}
          </p>
          <p className="text-sm text-muted">{t('admin.barcode', { barcode: product.barcode ?? t('admin.notGiven') })}</p>
          <p className="mt-1 text-sm">
            <span className="font-semibold">{submission.storeName}</span> ·{' '}
            {t('admin.seenSentShort', {
              seen: formatDate(submission.seenOn, language),
              sent: formatDate(submission.createdAt.slice(0, 10), language),
            })}
          </p>
          <ReceiptLineNote submission={submission} />
        </div>
        <span className="font-price text-2xl font-semibold">{formatKM(submission.price)}</span>
      </div>

      <div>
        <p className="text-sm font-medium">{t('admin.isExisting')}</p>
        {!likely ? (
          <p role="status" className="text-sm text-muted">
            {t('admin.lookingSimilar')}
          </p>
        ) : likely.failed ? (
          <p role="alert" className="text-sm text-danger">
            {t('admin.similarFailed')}
          </p>
        ) : likely.products.length === 0 ? (
          <p className="text-sm text-muted">{t('admin.noSimilar')}</p>
        ) : (
          <ul className="mt-1 divide-y divide-line border-t border-line text-sm">
            {likely.products.map((candidate) => (
              <li key={candidate.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block font-medium break-words">{candidate.name}</span>
                  <span className="block text-xs text-muted">
                    {[candidate.brand, candidate.size_label].filter(Boolean).join(' · ')}
                    {product.barcode && candidate.barcode === product.barcode && (
                      <span className="ml-2 font-semibold text-blue">{t('admin.sameBarcode')}</span>
                    )}
                  </span>
                </span>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => onDecide({ kind: 'link', product: candidate })}
                  disabled={busy}
                  className="px-3 text-sm"
                >
                  {t('admin.linkTo')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {likely && !likely.failed && (
        <LinkProductSearch
          alreadyShown={likely.products}
          submittedBarcode={product.barcode}
          busy={busy}
          onLink={(candidate) => onDecide({ kind: 'link', product: candidate })}
        />
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => onDecide({ kind: 'create' })} disabled={busy}>
          {busy ? t('common.saving') : t('admin.createNew')}
        </Button>
        <Button variant="secondary" type="button" onClick={() => onDecide({ kind: 'reject' })} disabled={busy}>
          {t('admin.reject')}
        </Button>
      </div>
    </article>
  )
}

function ReceiptLineNote({ submission }: { submission: AdminSubmission }) {
  const { t } = useT()
  if (!submission.receiptLine) return null
  return (
    <p className="text-sm text-muted">
      {t('admin.receiptLine')} <span className="font-price font-semibold text-navy">{submission.receiptLine}</span>.{' '}
      {t('admin.remembers', { store: submission.storeName })}
    </p>
  )
}

function formatKM(km: number): string {
  return `${km.toFixed(2)} KM`
}

export default Admin
