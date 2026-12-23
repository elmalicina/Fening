import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { supabase } from '../lib/supabase'
import { validateEmail } from '../lib/validation'
import { useT } from '../lib/language'

// "Forgot your password?": the person types their email and gets a link that
// opens /reset-password, where they choose a new password.
function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [failed, setFailed] = useState(false)
  const { language, t } = useT()

  // shown while typing, like on the sign-up page
  const emailError = email || submitted ? validateEmail(email, language) : null

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setFailed(false)
    if (validateEmail(email)) return

    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)

    // Supabase gives no error for an email that has no account, so nobody can
    // find out who is registered. Only real failures (e.g. too many requests) show.
    if (error) setFailed(true)
    else setSent(true)
  }

  if (sent)
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl sm:text-3xl">{t('forgot.checkTitle')}</h1>
        <p role="status" className="border border-line bg-surface p-3">
          {t('forgot.sentBefore')}
          <strong className="break-all">{email.trim()}</strong>
          {t('forgot.sentAfter')}
        </p>
        <Link to="/login" className="font-semibold text-blue hover:underline">
          {t('forgot.back')}
        </Link>
      </div>
    )

  return (
    <form noValidate onSubmit={handleSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl sm:text-3xl">{t('login.forgot')}</h1>
      <p className="text-muted">{t('forgot.intro')}</p>

      <TextField
        label={t('field.email')}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        errors={emailError ? [emailError] : []}
      />

      <Button type="submit" disabled={loading}>
        {loading ? t('forgot.sending') : t('forgot.send')}
      </Button>

      {failed && (
        <p role="alert" className="text-danger">
          {t('forgot.failed')}
        </p>
      )}

      <Link to="/login" className="font-semibold text-blue hover:underline">
        {t('forgot.back')}
      </Link>
    </form>
  )
}

export default ForgotPassword
