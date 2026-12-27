import { useEffect, useState } from 'react'
import Button from './Button'
import ZoomableImage from './ZoomableImage'
import { useT } from '../lib/language'
import { loadReviewPairs, resolveMatch, type ReviewListing, type ReviewPair } from '../lib/matchReview'

function MatchReview() {
  const [loaded, setLoaded] = useState<{ pairs: ReviewPair[]; failed: boolean } | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [errors, setErrors] = useState<Record<number, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const { t, tCount } = useT()

  useEffect(() => {
    let cancelled = false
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
    setBusyId(pair.id)
    setMessage(null)
    setErrors((current) => {
      const next = { ...current }
      delete next[pair.id]
      return next
    })
    try {
      await resolveMatch(pair.id, same)
      const pairs = await loadReviewPairs()
      setLoaded({ pairs, failed: false })
      setMessage(
        same
          ? t('matches.confirmed', { a: pair.a.name, b: pair.b.name })
          : t('matches.rejected', { a: pair.a.name, b: pair.b.name }),
      )
    } catch (error) {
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
        <p role="status" className="border border-line bg-surface p-5">
          {message}
        </p>
      )}

      {loaded.pairs.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-5">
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
    <article className="flex flex-col gap-4 border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-muted">{pair.reason}</p>
        <p className="text-sm">
          {t('matches.similarity')} <span className="font-price font-semibold">{Math.round(pair.score * 100)}%</span>
        </p>
      </div>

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
