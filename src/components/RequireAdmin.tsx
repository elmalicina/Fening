import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useRole } from '../lib/useRole'

function RequireAdmin({ children }: { children: ReactNode }) {
  const role = useRole()

  if (role === undefined)
    return (
      <p role="status" className="text-muted">
        Loading…
      </p>
    )
  if (role !== 'admin') return <Navigate to="/" replace />
  return children
}

export default RequireAdmin
