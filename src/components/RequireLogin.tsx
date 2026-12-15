import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../lib/buttonClass'
import { useSession } from '../lib/useSession'

// Shows its content only to logged-in Users. Guests see a short message with
// a way to log in, instead of being sent away without knowing why.
function RequireLogin({ children, message }: { children: ReactNode; message: string }) {
  const session = useSession()

  if (session === undefined)
    return (
      <p role="status" className="text-muted">
        Loading…
      </p>
    )
  if (session === null)
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-start gap-4 rounded-xl border border-line bg-surface p-6">
        <p>{message}</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/login" className={buttonClass('primary')}>
            Log in
          </Link>
          <Link to="/signup" className={buttonClass('secondary')}>
            Create an account
          </Link>
        </div>
      </div>
    )
  return children
}

export default RequireLogin
