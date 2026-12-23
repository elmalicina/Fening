// The "Matches" tab of the Admin area (ticket 13).
//
// The matcher (`npm run match`) could not tell whether some pairs of Listings
// are the same product. Each pair is shown side by side; the Admin confirms
// (same product: both are linked to one Product straight away) or rejects
// (different products: they stay apart). The decision is saved, so the
// matcher never asks about that pair again.
import { useEffect, useState } from 'react'
import Button from './Button'
import ZoomableImage from './ZoomableImage'
import { useT } from '../lib/language'
import { loadReviewPairs, resolveMatch, type ReviewListing, type ReviewPair } from '../lib/matchReview'

function MatchReview() {
  const [loaded, setLoaded] = useState<{ pairs: ReviewPair[]; failed: boolean } | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null) // the pair being decided
  const [errors, setErrors] = useState<Record<number, string>>({}) // per pair
  const [message, setMessage] = useState<string | null>(null) // what the last decision did
  const { t, tCount } = useT()

  // Loaded each time the tab opens, so it shows the latest list
  useEffect(() => {
    let cancelled = false // ignore the answer if the tab was closed meanwhile
    loadReviewPairs().then(
      (pairs) => {
        if (!cancelled) setLoaded({ pairs, failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ pairs: [], failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  async function decide(pair: ReviewPair, same: boolean) {
    setBusyId(pair.id) // disables both buttons, so it is decided only once
    setMessage(null)
    setErrors((current) => {
      // clear this card's old error (a copy, so React sees the change)
      const next = { ...current }
      delete next[pair.id]
      return next
    })
    try {
      await resolveMatch(pair.id, same)
      // A confirm can merge whole Products, which can settle other pairs too,
      // so the list is read again instead of only removing this pair.
      const pairs = await loadReviewPairs()
      setLoaded({ pairs, failed: false })
      setMessage(
        same
          ? t('matches.confirmed', { a: pair.a.name, b: pair.b.name })
          : t('matches.rejected', { a: pair.a.name, b: pair.b.name }),
      )
    } catch (error) {
      // The database explains what went wrong (e.g. another Admin decided it first)
      setErrors((current) => ({ ...current, [pair.id]: (error as Error).message }))
    } finally {
      setBusyId(null)
    }
  }

  if (!loaded)
    return (
      <p role="status" className="text-muted">
        {t('matches.loading')}
      </p>
    )
  if (loaded.failed)
    return (
      <p role="alert" className="text-danger">
        {t('matches.loadFailed')}
      </p>
    )

  return (
    <div className="flex flex-col gap-4">
      {message && (
        <p role="status" className="border border-line bg-surface p-4">
          {message}
        </p>
      )}

      {loaded.pairs.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-6">
          {t('matches.none')}
        </p>
      ) : (
        <>
          <h2 className="text-lg">
            {tCount('matches.waiting', loaded.pairs.length)}
          </h2>
          <ul className="flex flex-col gap-3">
            {loaded.pairs.map((pair) => (
              <li key={pair.id}>
                <PairCard
                  pair={pair}
                  busy={busyId === pair.id}
                  error={errors[pair.id]}
                  onDecide={(same) => decide(pair, same)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function PairCard({
  pair,
  busy,
  error,
  onDecide,
}: {
  pair: ReviewPair
  busy: boolean
  error: string | undefined
  onDecide: (same: boolean) => void
}) {
  const { t } = useT()
  return (
    <article className="flex flex-col gap-4 border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-muted">{pair.reason}</p>
        {/* the score is 0 to 1; shown as a percentage, e.g. 0.86 → 86% */}
        <p className="text-sm">
          {t('matches.similarity')} <span className="font-price font-semibold">{Math.round(pair.score * 100)}%</span>
        </p>
      </div>

      {/* Side by side on wider screens, one under the other on phones */}
      <div className="grid gap-3 sm:grid-cols-2">
        <ListingSide listing={pair.a} />
        <ListingSide listing={pair.b} />
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => onDecide(true)} disabled={busy}>
          {busy ? t('common.saving') : t('matches.confirm')}
        </Button>
        <Button variant="secondary" type="button" onClick={() => onDecide(false)} disabled={busy}>
          {t('matches.reject')}
        </Button>
      </div>
    </article>
  )
}

// One Listing of the pair: picture, Store, the Store's own name, brand and size.
function ListingSide({ listing }: { listing: ReviewListing }) {
  const { t } = useT()
  return (
    <div className="flex flex-col gap-2 border border-line p-3">
      <ZoomableImage url={listing.imageUrl} name={listing.name} size="lg" />
      <p className="text-sm font-semibold">{listing.storeName}</p>
      <p className="font-medium break-words">{listing.name}</p>
      <p className="text-sm text-muted">{listing.details || t('matches.unknown')}</p>
      {listing.url && (
        <a href={listing.url} target="_blank" rel="noreferrer" className="text-sm text-blue underline">
          {t('matches.openShop')}
        </a>
      )}
    </div>
  )
}

export default MatchReview
