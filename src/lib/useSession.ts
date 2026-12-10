import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

// undefined = still checking, null = nobody is logged in
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    // 1. Who is logged in right now?
    supabase.auth.getSession().then(({ data }) => setSession(data.session))

    // 2. Update whenever someone logs in or out
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) =>
      setSession(newSession),
    )
    return () => data.subscription.unsubscribe() // stop listening on leave
  }, [])

  return session
}
