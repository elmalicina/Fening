import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import PasswordField from '../components/PasswordField'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'
import { validateConfirmPassword, validatePassword } from '../lib/validation'

// The page the link in the reset email opens. Supabase reads the link and logs
// the person in for this one purpose, so a session means the link was good.
function ResetPassword() {
  const session = useSession() // undefined = still checking, null = no valid link
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)

  // shown while typing, with the same rules as sign-up
  const passwordErrors = password || submitted ? validatePassword(password) : []
  const confirmError = confirmPassword || submitted ? validateConfirmPassword(password, confirmPassword) : null

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setMessage('')
    if (validatePassword(password).length > 0 || validateConfirmPassword(password, confirmPassword)) return

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (error) setMessage(error.message)
    else setDone(true)
  }

  if (session === undefined)
    return (
      <p role="status" className="text-muted">
        Checking the link…
      </p>
    )

  if (done)
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl sm:text-3xl">Password changed</h1>
        <p role="status" className="border border-line bg-surface p-3">
          Your new password is saved and you are logged in.
        </p>
        <Link to="/" className="font-semibold text-blue hover:underline">
          Go to the home page
        </Link>
      </div>
    )

  if (session === null)
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl sm:text-3xl">Link not valid</h1>
        <p role="alert" className="text-danger">
          This link has expired or was already used. Ask for a new one.
        </p>
        <Link to="/forgot-password" className="font-semibold text-blue hover:underline">
          Send me a new link
        </Link>
      </div>
    )

  return (
    <form noValidate onSubmit={handleSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl sm:text-3xl">Choose a new password</h1>

      <PasswordField
        label="New password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        errors={passwordErrors}
      />

      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        errors={confirmError ? [confirmError] : []}
      />

      <Button type="submit" disabled={loading}>
        {loading ? 'Saving…' : 'Save new password'}
      </Button>

      {message && (
        <p role="alert" className="text-danger">
          {message}
        </p>
      )}
    </form>
  )
}

export default ResetPassword
