// My submissions (ticket 14): /submissions. The prices this User sent in,
// newest first, with their status: waiting, approved or rejected.
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../lib/buttonClass'
import { loadMySubmissions, type Submission, type SubmissionStatus } from '../lib/submissions'
import { useSession } from '../lib/useSession'

// How each status looks: a short word and its colour
const STATUS: Record<SubmissionStatus, { label: string; className: string }> = {
  pending: { label: 'Waiting for review', className: 'border-line-strong text-muted' },
  approved: { label: 'Approved', className: 'border-navy bg-navy text-white' },
  rejected: { label: 'Rejected', className: 'border-danger text-danger' },
}

function MySubmissions() {
  const session = useSession()
  const userId = session?.user.id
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
        <h1 className="text-2xl sm:text-3xl">My submissions</h1>
        <p className="mt-1 text-sm text-muted">
          Prices you sent in. An approved price shows up in comparisons.
        </p>
      </div>

      {!current ? (
        <p role="status" className="text-muted">
          Loading your submissions…
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          Couldn’t load your submissions. Try again later.
        </p>
      ) : current.submissions.length === 0 ? (
        <div className="flex flex-col items-start gap-4 border border-line bg-surface p-6">
          <p role="status">
            You haven’t sent any prices yet. Find a product in search and click “Submit a price”.
          </p>
          <Link to="/search" className={buttonClass('primary')}>
            Search products
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-line border border-line bg-surface">
          {current.submissions.map((submission) => (
            <li key={submission.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium break-words">{submission.productName}</p>
                <p className="text-sm text-muted">
                  {submission.storeName} · seen {formatDate(submission.seenOn)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-price font-semibold">{submission.price.toFixed(2)} KM</span>
                <span className={`border px-2 py-0.5 text-xs font-semibold ${STATUS[submission.status].className}`}>
                  {STATUS[submission.status].label}
                </span>
              </div>
            </li>
          ))}
        </ul>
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

export default MySubmissions
