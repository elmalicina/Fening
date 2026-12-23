import type { ReactNode } from 'react'
import type { MessageKey } from '../i18n/bs'
import { Link } from 'react-router'
import { buttonClass } from '../lib/buttonClass'
import { useT } from '../lib/language'
import { useSession } from '../lib/useSession'

// Shows its content only to logged-in Users. Guests see a short message with
// a way to log in, instead of being sent away without knowing why.
function RequireLogin({ children, message }: { children: ReactNode; message: MessageKey }) {
  const session = useSession()
  const { t } = useT()

  if (session === undefined)
    return (
      <p role="status" className="text-muted">
        {t('common.loading')}
      </p>
    )
  if (session === null)
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-start gap-4 border border-line bg-surface p-6">
        <p>{t(message)}</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/login" className={buttonClass('primary')}>
            {t('common.logIn')}
          </Link>
          <Link to="/signup" className={buttonClass('secondary')}>
            {t('common.createAccount')}
          </Link>
        </div>
      </div>
    )
  return children
}

export default RequireLogin
