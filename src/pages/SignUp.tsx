import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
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
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const { language, t } = useT()
  const [submitted, setSubmitted] = useState(false)

  const usernameError = username || submitted ? validateUsername(username, language) : null
  const emailError = email || submitted ? validateEmail(email, language) : null
  const passwordErrors = password || submitted ? validatePassword(password, language) : []
  const confirmError =
    confirmPassword || submitted ? validateConfirmPassword(password, confirmPassword, language) : null

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setSubmitted(true)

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
    <form
      noValidate
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
    >
      <Mascot pose="wave" className="mx-auto h-32" />
      <h1 className="text-2xl sm:text-3xl">{t('common.createAccount')}</h1>

      <TextField
        label={t('field.username')}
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
