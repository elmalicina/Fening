import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import Button from '../components/Button'
import GoogleButton from '../components/GoogleButton'
import PasswordField from '../components/PasswordField'
import Mascot from '../components/Mascot'
import TextField from '../components/TextField'
import { loginErrorMessage } from '../lib/authMessages'
import { supabase } from '../lib/supabase'
import { validateEmail } from '../lib/validation'
import { useT } from '../lib/language'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const { language, t } = useT()

  // Only the email is checked while typing. The password rules are not shown on
  // login: an older password may not follow them, and it is checked by Supabase.
  const emailError = email ? validateEmail(email, language) : null

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    // Supabase saves the session in the browser by itself
    if (error) {
      setMessage(loginErrorMessage(error, language))
      setLoading(false)
    } else {
      navigate('/') // go to the home page, which shows who is logged in
    }
  }

  return (
    // max-w-sm keeps the form narrow and centred, also on a wide screen
    <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <Mascot pose="wave" className="mx-auto h-32" />
      <h1 className="text-2xl sm:text-3xl">{t('common.logIn')}</h1>

      <GoogleButton />
      <p className="text-center text-sm text-muted">{t('login.orEmail')}</p>

      <TextField
        label={t('field.email')}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        errors={emailError ? [emailError] : []}
      />

      <PasswordField
        label={t('field.password')}
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <Link to="/forgot-password" className="self-start font-semibold text-blue hover:underline">
        {t('login.forgot')}
      </Link>

      <Button type="submit" disabled={loading}>
        {loading ? t('login.loggingIn') : t('common.logIn')}
      </Button>

      {message && (
        <p role="status" className="text-danger">
          {message}
        </p>
      )}

      <p className="text-muted">
        {t('login.noAccount')}{' '}
        <Link to="/signup" className="font-semibold text-blue hover:underline">
          {t('login.createOne')}
        </Link>
      </p>
    </form>
  )
}

export default Login
