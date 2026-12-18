// Admin area (ticket 14): review submitted prices. Only Admins get here
// (RequireAdmin in App.tsx), and the database checks it again.
//
// Three tabs:
// - Prices to review: each pending submission next to the same Product's current
//   prices at the other Stores, so a wrong number stands out. Approve adds
//   the Price; Reject changes nothing public.
// - Price history: every submission of every User and its status, newest first
//   (read only: decisions are never changed or deleted).
// - Product matches (ticket 13): pairs of Listings the matcher was not sure about;
//   see components/MatchReview.tsx.
import { useEffect, useState } from 'react'
import Button from '../components/Button'
import MatchReview from '../components/MatchReview'
import StatusBadge from '../components/StatusBadge'
import { compareStores, type ListingPrice, type Store } from '../lib/compare'
import { loadPrices, loadStores, localDate } from '../lib/prices'
import { priceWarning } from '../lib/review'
import {
  loadAllSubmissions,
  loadPendingSubmissions,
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
  const [tab, setTab] = useState<'waiting' | 'history' | 'matches'>('waiting')
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null) // the submission being decided
  const [errors, setErrors] = useState<Record<number, string>>({}) // per submission
  const [message, setMessage] = useState<string | null>(null) // what the last decision did

  useEffect(() => {
    let cancelled = false // ignore the answer if we left the page meanwhile

    async function load() {
      const submissions = await loadPendingSubmissions()
      // The current prices of every Product in the queue, in one go
      const productIds = [...new Set(submissions.map((s) => s.productId))]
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

  async function decide(submission: PendingSubmission, approve: boolean) {
    setBusyId(submission.id) // disables both buttons, so it is decided only once
    setMessage(null)
    setErrors((current) => {
      // clear this card's old error (a copy, so React sees the change)
      const next = { ...current }
      delete next[submission.id]
      return next
    })
    try {
      await reviewSubmission(submission.id, approve)
      // Decided: take it off the queue
      setLoaded((current) =>
        current && { ...current, submissions: current.submissions.filter((s) => s.id !== submission.id) },
      )
      setMessage(
        approve
          ? `Approved: ${submission.productName} at ${submission.storeName} now shows ${formatKM(submission.price)}.`
          : `Rejected: ${submission.productName} at ${submission.storeName}. Nothing public changed.`,
      )
    } catch (error) {
      // The database explains what went wrong (e.g. the Store got an online price)
      setErrors((current) => ({ ...current, [submission.id]: (error as Error).message }))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">Admin area</h1>
        <p className="mt-1 text-sm text-muted">
          Submitted prices and uncertain product matches wait here for an Admin’s decision.
        </p>
      </div>

      {/* The tabs. aria-pressed tells screen readers which one is open. */}
      <div className="flex gap-2 border-b border-line">
        {(['waiting', 'history', 'matches'] as const).map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            aria-pressed={tab === name}
            className="-mb-px min-h-11 border-b-2 border-transparent px-3 font-semibold text-muted aria-pressed:border-navy aria-pressed:text-navy"
          >
            {name === 'waiting'
              ? `Prices to review${loaded && !loaded.failed ? ` (${loaded.submissions.length})` : ''}`
              : name === 'history'
                ? 'Price history'
                : 'Product matches'}
          </button>
        ))}
      </div>

      {/* Matches shows its own messages */}
      {message && tab !== 'matches' && (
        <p role="status" className="border border-line bg-surface p-4">
          {message}
        </p>
      )}

      {/* History and Matches are loaded each time their tab opens, so they show the latest data */}
      {tab === 'matches' ? (
        <MatchReview />
      ) : tab === 'history' ? (
        <SubmissionHistory />
      ) : !loaded ? (
        <p role="status" className="text-muted">
          Loading submissions…
        </p>
      ) : loaded.failed ? (
        <p role="alert" className="text-danger">
          Couldn’t load submissions. Try again later.
        </p>
      ) : loaded.submissions.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-6">
          No submissions are waiting. Everything is reviewed.
        </p>
      ) : (
        <>
          <h2 className="text-lg">
            {loaded.submissions.length === 1 ? '1 submission waiting' : `${loaded.submissions.length} submissions waiting`}
          </h2>
          <ul className="flex flex-col gap-3">
            {loaded.submissions.map((submission) => (
              <li key={submission.id}>
                <SubmissionCard
                  submission={submission}
                  stores={loaded.stores}
                  prices={loaded.prices}
                  busy={busyId === submission.id}
                  error={errors[submission.id]}
                  onDecide={(approve) => decide(submission, approve)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

type HistoryFilter = 'all' | SubmissionStatus

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'pending', label: 'Not reviewed yet' },
]

// Every submission of every User, newest first, like "My submissions".
// Names are not shown: only "you" for the Admin's own submissions and decisions.
function SubmissionHistory() {
  const session = useSession()
  const me = session?.user.id
  const [loaded, setLoaded] = useState<{ submissions: AdminSubmission[]; failed: boolean } | null>(null)
  const [filter, setFilter] = useState<HistoryFilter>('all')

  useEffect(() => {
    let cancelled = false // ignore the answer if the tab was closed meanwhile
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
        Loading history…
      </p>
    )
  if (loaded.failed)
    return (
      <p role="alert" className="text-danger">
        Couldn’t load the history. Try again later.
      </p>
    )

  const shown = loaded.submissions.filter((s) => filter === 'all' || s.status === filter)

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filter by status">
        <ul className="flex flex-wrap gap-2">
          {FILTERS.map(({ value, label }) => {
            const count = loaded.submissions.filter((s) => value === 'all' || s.status === value).length
            return (
              <li key={value}>
                <button
                  type="button"
                  onClick={() => setFilter(value)}
                  aria-pressed={filter === value}
                  className="min-h-10 border border-line bg-surface px-3 text-sm font-medium aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white"
                >
                  {label} ({count})
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {shown.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-6">
          {loaded.submissions.length === 0 ? 'No prices have been submitted yet.' : 'No submissions with this status.'}
        </p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-surface">
          {shown.map((submission) => (
            <li key={submission.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium break-words">{submission.productName}</p>
                <p className="text-sm text-muted">
                  {[submission.productDetails, submission.storeName].filter(Boolean).join(' · ')}
                </p>
                <p className="text-xs text-muted">
                  Seen {formatDate(submission.seenOn)} · sent {formatDate(submission.createdAt.slice(0, 10))}
                  {submission.userId === me && ' by you'}
                  {submission.reviewedAt &&
                    ` · ${submission.status} ${formatDate(submission.reviewedAt.slice(0, 10))}${
                      submission.reviewedBy === me ? ' by you' : ''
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
  // The same rules as the compare page (sales, cheapest Listing, outdated),
  // for this one Product at every other Store.
  const others = compareStores({
    items: [{ productId: submission.productId, name: submission.productName, quantity: 1 }],
    prices,
    stores: stores.filter((store) => store.id !== submission.storeId),
    today: localDate(new Date()),
  }).flatMap((breakdown) => breakdown.lines.map((line) => ({ store: breakdown.store, line })))

  const warning = priceWarning(
    submission.price,
    others.map((other) => other.line.unitPrice),
  )

  return (
    <article className="flex flex-col gap-4 border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-heading text-lg font-semibold break-words">{submission.productName}</p>
          {submission.productDetails && <p className="text-sm text-muted">{submission.productDetails}</p>}
          <p className="mt-1 text-sm">
            <span className="font-semibold">{submission.storeName}</span> · seen {formatDate(submission.seenOn)} ·
            sent {formatDate(submission.createdAt.slice(0, 10))}
          </p>
        </div>
        <span className="font-price text-2xl font-semibold">{formatKM(submission.price)}</span>
      </div>

      {warning && (
        <p role="alert" className="text-sm font-semibold text-warning">
          {warning === 'much-higher'
            ? 'Much higher than at the other stores. Check for a typo (for example 18,90 instead of 1,89).'
            : 'Much lower than at the other stores. Check that it is the same product and size.'}
        </p>
      )}

      <div>
        <p className="text-sm font-medium">Prices at other stores</p>
        {others.length === 0 ? (
          <p className="text-sm text-muted">No other store has a price for this product.</p>
        ) : (
          <ul className="mt-1 divide-y divide-line border-t border-line text-sm">
            {others.map(({ store, line }) => (
              <li key={store.id} className="flex justify-between gap-3 py-1.5">
                <span>
                  {store.name}
                  {line.onSale && <span className="ml-2 text-xs font-semibold text-blue">Sale</span>}
                  {line.outdated && <span className="ml-2 text-xs text-warning">{line.ageDays} days old</span>}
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
          {busy ? 'Saving…' : 'Approve'}
        </Button>
        <Button variant="secondary" type="button" onClick={() => onDecide(false)} disabled={busy}>
          Reject
        </Button>
      </div>
    </article>
  )
}

// 1.89 → "1.89 KM"
function formatKM(km: number): string {
  return `${km.toFixed(2)} KM`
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

export default Admin
