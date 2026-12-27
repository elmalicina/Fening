import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import PasswordField from '../components/PasswordField'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'
import { validateConfirmPassword, validatePassword } from '../lib/validation'
import { useT } from '../lib/language'

function ResetPassword() {
  const session = useSession()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const { language, t } = useT()

  const passwordErrors = password || submitted ? validatePassword(password, language) : []
  const confirmError = confirmPassword || submitted ? validateConfirmPassword(password, confirmPassword, language) : null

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
        {t('reset.checking')}
      </p>
    )

  if (done)
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl sm:text-3xl">{t('reset.doneTitle')}</h1>
        <p role="status" className="border border-line bg-surface p-5">
          {t('reset.doneText')}
        </p>
        <Link to="/" className="font-semibold text-blue hover:underline">
          {t('reset.home')}
        </Link>
      </div>
    )

  if (session === null)
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl sm:text-3xl">{t('reset.invalidTitle')}</h1>
        <p role="alert" className="text-danger">
          {t('reset.invalidText')}
        </p>
        <Link to="/forgot-password" className="font-semibold text-blue hover:underline">
          {t('reset.newLink')}
        </Link>
      </div>
    )

  return (
    <form noValidate onSubmit={handleSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl sm:text-3xl">{t('reset.title')}</h1>

      <PasswordField
        label={t('field.newPassword')}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        errors={passwordErrors}
      />

      <PasswordField
        label={t('field.confirmNewPassword')}
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        errors={confirmError ? [confirmError] : []}
      />

      <Button type="submit" disabled={loading}>
        {loading ? t('common.saving') : t('reset.save')}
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
