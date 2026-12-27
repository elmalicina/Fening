import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useSession } from './useSession'

export type Role = 'user' | 'admin'

export function useRole() {
  const session = useSession()
  const userId = session?.user.id
  const [result, setResult] = useState<{
    userId: string
    role: Role | null
  } | null>(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false

    supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single()
      .then(({ data }) => {
        if (!cancelled) setResult({ userId, role: (data?.role as Role) ?? null })
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  if (session === undefined) return undefined
  if (!userId) return null
  if (result?.userId !== userId) return undefined
  return result.role
}
