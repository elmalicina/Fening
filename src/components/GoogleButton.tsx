import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { buttonClass } from '../lib/buttonClass'
import { useT } from '../lib/language'

// "Continue with Google": opens Google's own login page, then comes back to the
// site. A first-time Google user gets an account by it, an existing one is logged
// in. It needs the Google provider switched on in the Supabase dashboard
// (Authentication > Providers > Google) with a Google OAuth client.
function GoogleButton() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { t } = useT()

  async function handleClick() {
    setBusy(true)
    setError('')
    const { error: failure } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    // On success the browser leaves for Google, so there is nothing more to do here
    if (failure) {
      setError(t('google.failed'))
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={handleClick} disabled={busy} className={buttonClass('secondary')}>
        {busy ? t('google.opening') : t('google.continue')}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default GoogleButton
