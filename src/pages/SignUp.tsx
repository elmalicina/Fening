import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import GoogleButton from '../components/GoogleButton'
import PasswordField from '../components/PasswordField'
import TextField from '../components/TextField'
import { supabase } from '../lib/supabase'
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
  validateUsername,
} from '../lib/validation'

function SignUp() {
  // "State" is what the page remembers while you use it
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  // true after the first press on "Sign up": then empty boxes show their errors too
  const [submitted, setSubmitted] = useState(false)

  // What is wrong with each field. It is worked out again on every key press,
  // so the messages appear (and disappear) while the person types. An untouched,
  // empty box stays quiet until they press "Sign up".
  const usernameError = username || submitted ? validateUsername(username) : null
  const emailError = email || submitted ? validateEmail(email) : null
  const passwordErrors = password || submitted ? validatePassword(password) : []
  const confirmError =
    confirmPassword || submitted ? validateConfirmPassword(password, confirmPassword) : null

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page
    setMessage('')
    setSubmitted(true)

    // If anything is wrong, stop here: nothing is sent to Supabase.
    if (
      validateUsername(username) ||
      validateEmail(email) ||
      validatePassword(password).length > 0 ||
      validateConfirmPassword(password, confirmPassword)
    )
      return

    setLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // the username is kept with the account; it does not have to be unique
      options: { data: { username: username.trim() } },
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

      <GoogleButton />
      <p className="text-center text-sm text-muted">or sign up with your email</p>

      {/* TextField shows the errors under the input; [] = no errors */}
      <TextField
        label="Username"
        // "nickname", not "username": the browser treats "username" as the login
        // name and fills in the email or a saved login
        autoComplete="nickname"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        errors={usernameError ? [usernameError] : []}
      />

      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        errors={emailError ? [emailError] : []}
      />

      <PasswordField
        label="Password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        errors={passwordErrors}
      />

      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        errors={confirmError ? [confirmError] : []}
      />

      <Button type="submit" disabled={loading}>
        {loading ? 'Creating…' : 'Sign up'}
      </Button>

      {message && (
        <p role="status" className="border border-line bg-surface p-3">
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
