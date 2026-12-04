// The one Supabase client for the whole app.
// Import it where you need it:  import { supabase } from './lib/supabase'
//
// Vite only exposes variables that start with VITE_ to the browser.
// Put them in .env.local (copy .env.example). Never put a secret or
// service_role key here: this code runs in the user's browser.
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Fail early with a clear message (the values themselves are never shown).
if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. ' +
      'Copy .env.example to .env.local and fill in the values.',
  )
}

export const supabase = createClient(supabaseUrl, supabaseKey)
