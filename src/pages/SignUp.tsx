import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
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
    <form
      noValidate
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
    >
      <h1 className="text-2xl sm:text-3xl">Create an account</h1>

      {/* TextField shows the errors under the input; [] = no errors */}
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        errors={emailError ? [emailError] : []}
      />

      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        errors={passwordErrors}
      />

      <TextField
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        errors={confirmError ? [confirmError] : []}
      />

      <Button type="submit" disabled={loading}>
        {loading ? 'Creating…' : 'Sign up'}
      </Button>

      {message && (
        <p role="status" className="rounded-lg border border-line bg-surface p-3">
          {message}
        </p>
      )}

      <p className="text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-blue hover:underline">
          Log in
        </Link>
      </p>
    </form>
  )
}

export default SignUp
