// The status of a price submission as a small label (ticket 14).
// Used on "My submissions" and in the Admin history, so both look the same.
import type { MessageKey } from '../i18n/bs'
import { useT } from '../lib/language'
import type { SubmissionStatus } from '../lib/submissions'

const STATUS: Record<SubmissionStatus, { label: MessageKey; className: string }> = {
  pending: { label: 'status.pending', className: 'border-line-strong text-muted' },
  approved: { label: 'status.approved', className: 'border-navy bg-navy text-surface' },
  rejected: { label: 'status.rejected', className: 'border-danger text-danger' },
}

function StatusBadge({ status }: { status: SubmissionStatus }) {
  const { t } = useT()
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS[status].className}`}>
      {t(STATUS[status].label)}
    </span>
  )
}

export default StatusBadge
