import { useState, type SubmitEvent } from 'react'
import { supabase } from '../lib/supabase'
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from '../lib/validation'

function SignUp() {
  // "State" is what the page remembers while you use it
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  // What is wrong with each field (empty = nothing wrong)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordErrors, setPasswordErrors] = useState<string[]>([])
  const [confirmError, setConfirmError] = useState<string | null>(null)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page
    setMessage('')

    // Check the form first. If anything is wrong, show it and stop here:
    // nothing is sent to Supabase.
    const newEmailError = validateEmail(email)
    const newPasswordErrors = validatePassword(password)
    const newConfirmError = validateConfirmPassword(password, confirmPassword)

    setEmailError(newEmailError)
    setPasswordErrors(newPasswordErrors)
    setConfirmError(newConfirmError)

    if (newEmailError || newPasswordErrors.length > 0 || newConfirmError) return

    setLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    })

    if (error) setMessage(error.message)
    else if (data.user?.identities?.length === 0)
      setMessage('An account with this email already exists.')
    else if (data.session) setMessage('Account created. You are logged in.')
    else setMessage('Check your email to confirm your account.')

    setLoading(false)
  }

  return (
    // noValidate turns off the browser's own pop-ups, so our messages show
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Create an account</h1>

      <label className="flex flex-col">
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={emailError !== null}
          className="rounded border p-2"
        />
        {emailError && (
          <span role="alert" className="text-sm text-red-600">
            {emailError}
          </span>
        )}
      </label>

      <label className="flex flex-col">
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={passwordErrors.length > 0}
          className="rounded border p-2"
        />
        {passwordErrors.length > 0 && (
          <ul role="alert" className="list-disc pl-5 text-sm text-red-600">
            {passwordErrors.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        )}
      </label>

      <label className="flex flex-col">
        Confirm password
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          aria-invalid={confirmError !== null}
          className="rounded border p-2"
        />
        {confirmError && (
          <span role="alert" className="text-sm text-red-600">
            {confirmError}
          </span>
        )}
      </label>

      <button
        type="submit"
        disabled={loading}
        className="rounded bg-black p-2 text-white disabled:opacity-50"
      >
        {loading ? 'Creating...' : 'Sign up'}
      </button>

      {message && <p role="status">{message}</p>}
    </form>
  )
}

export default SignUp
