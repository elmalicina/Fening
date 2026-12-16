// The status of a price submission as a small label (ticket 14).
// Used on "My submissions" and in the Admin history, so both look the same.
import type { SubmissionStatus } from '../lib/submissions'

const STATUS: Record<SubmissionStatus, { label: string; className: string }> = {
  pending: { label: 'Waiting for review', className: 'border-line-strong text-muted' },
  approved: { label: 'Approved', className: 'border-navy bg-navy text-white' },
  rejected: { label: 'Rejected', className: 'border-danger text-danger' },
}

function StatusBadge({ status }: { status: SubmissionStatus }) {
  return (
    <span className={`border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS[status].className}`}>
      {STATUS[status].label}
    </span>
  )
}

export default StatusBadge
