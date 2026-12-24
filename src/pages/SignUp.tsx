import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import GoogleButton from '../components/GoogleButton'
import PasswordField from '../components/PasswordField'
import Mascot from '../components/Mascot'
import TextField from '../components/TextField'
import { supabase } from '../lib/supabase'
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
  validateUsername,
} from '../lib/validation'
import { useT } from '../lib/language'

function SignUp() {
  // "State" is what the page remembers while you use it
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const { language, t } = useT()
  // true after the first press on "Sign up": then empty boxes show their errors too
  const [submitted, setSubmitted] = useState(false)

  // What is wrong with each field. It is worked out again on every key press,
  // so the messages appear (and disappear) while the person types. An untouched,
  // empty box stays quiet until they press "Sign up".
  const usernameError = username || submitted ? validateUsername(username, language) : null
  const emailError = email || submitted ? validateEmail(email, language) : null
  const passwordErrors = password || submitted ? validatePassword(password, language) : []
  const confirmError =
    confirmPassword || submitted ? validateConfirmPassword(password, confirmPassword, language) : null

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
      setMessage(t('signup.exists'))
    else if (data.session) setMessage(t('signup.loggedIn'))
    else setMessage(t('signup.checkEmail'))

    setLoading(false)
  }

  return (
    // noValidate turns off the browser's own pop-ups, so our messages show
    <form
      noValidate
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
    >
      <Mascot pose="wave" className="mx-auto h-32" />
      <h1 className="text-2xl sm:text-3xl">{t('common.createAccount')}</h1>

      <GoogleButton />
      <p className="text-center text-sm text-muted">{t('signup.orEmail')}</p>

      {/* TextField shows the errors under the input; [] = no errors */}
      <TextField
        label={t('field.username')}
        // "nickname", not "username": the browser treats "username" as the login
        // name and fills in the email or a saved login
        autoComplete="nickname"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        errors={usernameError ? [usernameError] : []}
      />

      <TextField
        label={t('field.email')}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        errors={emailError ? [emailError] : []}
      />

      <PasswordField
        label={t('field.password')}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        errors={passwordErrors}
      />

      <PasswordField
        label={t('field.confirmPassword')}
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        errors={confirmError ? [confirmError] : []}
      />

      <Button type="submit" disabled={loading}>
        {loading ? t('signup.creating') : t('signup.submit')}
      </Button>

      {message && (
        <p role="status" className="border border-line bg-surface p-5">
          {message}
        </p>
      )}

      <p className="text-muted">
        {t('signup.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-blue hover:underline">
          {t('common.logIn')}
        </Link>
      </p>
    </form>
  )
}

export default SignUp
