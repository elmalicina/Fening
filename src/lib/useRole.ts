import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useSession } from './useSession'

export type Role = 'user' | 'admin'

// undefined = still checking, null = not logged in or no profile found
export function useRole() {
  const session = useSession()
  const userId = session?.user.id
  const [result, setResult] = useState<{
    userId: string
    role: Role | null
  } | null>(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false // ignore the answer if we left the page meanwhile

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

  if (session === undefined) return undefined // still checking login
  if (!userId) return null // nobody logged in
  if (result?.userId !== userId) return undefined // still loading the role
  return result.role
}
