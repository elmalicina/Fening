import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { supabase } from '../lib/supabase'
import { validateEmail } from '../lib/validation'

// "Forgot your password?": the person types their email and gets a link that
// opens /reset-password, where they choose a new password.
function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [failed, setFailed] = useState(false)

  // shown while typing, like on the sign-up page
  const emailError = email || submitted ? validateEmail(email) : null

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
        <h1 className="text-2xl sm:text-3xl">Check your email</h1>
        <p role="status" className="border border-line bg-surface p-3">
          If an account exists for <strong className="break-all">{email.trim()}</strong>, we sent a link to choose a new
          password. It can take a minute. Look in your spam folder too.
        </p>
        <Link to="/login" className="font-semibold text-blue hover:underline">
          Back to log in
        </Link>
      </div>
    )

  return (
    <form noValidate onSubmit={handleSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl sm:text-3xl">Forgot your password?</h1>
      <p className="text-muted">Type your email and we will send you a link to choose a new one.</p>

      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        errors={emailError ? [emailError] : []}
      />

      <Button type="submit" disabled={loading}>
        {loading ? 'Sending…' : 'Send reset link'}
      </Button>

      {failed && (
        <p role="alert" className="text-danger">
          Couldn’t send the email. Wait a minute and try again.
        </p>
      )}

      <Link to="/login" className="font-semibold text-blue hover:underline">
        Back to log in
      </Link>
    </form>
  )
}

export default ForgotPassword
