// My submissions (ticket 14): /submissions. The prices this User sent in,
// newest first, with their status: waiting, approved or rejected.
// New Products (ticket 15) are marked "new product".
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Mascot from '../components/Mascot'
import StatusBadge from '../components/StatusBadge'
import { buttonClass } from '../lib/buttonClass'
import { useT } from '../lib/language'
import { dateLocale, type Language } from '../lib/translate'
import { loadMySubmissions, type Submission } from '../lib/submissions'
import { useSession } from '../lib/useSession'

function MySubmissions() {
  const session = useSession()
  const userId = session?.user.id
  const { language, t } = useT()
  const [loaded, setLoaded] = useState<{ userId: string; submissions: Submission[]; failed: boolean } | null>(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false // ignore the answer if we left the page meanwhile

    loadMySubmissions(userId).then(
      (submissions) => {
        if (!cancelled) setLoaded({ userId, submissions, failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ userId, submissions: [], failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [userId])

  // Only show what was loaded for the person logged in now
  const current = loaded?.userId === userId ? loaded : null

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">{t('mySubmissions.title')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('mySubmissions.intro')}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/submit/receipt" className={buttonClass('secondary')}>
            {t('mySubmissions.fromReceipt')}
          </Link>
          <Link to="/submit/new" className={buttonClass('secondary')}>
            {t('mySubmissions.newProduct')}
          </Link>
        </div>
      </div>

      {!current ? (
        <p role="status" className="text-muted">
          {t('mySubmissions.loading')}
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          {t('mySubmissions.loadFailed')}
        </p>
      ) : current.submissions.length === 0 ? (
        <div>
          <Mascot pose="thinking" className="ml-6 h-28" />
          <div className="flex flex-col items-start gap-4 border border-line bg-surface p-5">
            <p role="status">
              {t('mySubmissions.none')}
            </p>
            <Link to="/search" className={buttonClass('primary')}>
              {t('list.searchProducts')}
            </Link>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-line border border-line bg-surface">
          {current.submissions.map((submission) => (
            <li key={submission.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="font-medium break-words">{submission.productName}</p>
                <p className="text-sm text-muted">
                  {submission.storeName} · {t('mySubmissions.seen', { date: formatDate(submission.seenOn, language) })}
                  {submission.isNewProduct && ` · ${t('mySubmissions.isNew')}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-price font-semibold">{submission.price.toFixed(2)} KM</span>
                <StatusBadge status={submission.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// '2026-12-16' → "16 Dec 2026" (shown in UTC, so the day never moves)
function formatDate(date: string, language: Language): string {
  return new Date(date).toLocaleDateString(dateLocale(language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default MySubmissions
