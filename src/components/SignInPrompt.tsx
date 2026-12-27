import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../lib/buttonClass'
import { useT } from '../lib/language'

type SignInPromptProps = {
  open: boolean
  onClose: () => void
  title?: string
  message: string
}

function SignInPrompt({ open, onClose, title, message }: SignInPromptProps) {
  const { t } = useT()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={() => {
        if (!dialogRef.current?.open) onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      aria-labelledby="sign-in-prompt-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm animate-rise border-2 border-navy bg-surface p-0 text-navy backdrop:bg-navy/50 dark:backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-4 p-5">
        <h2 id="sign-in-prompt-title" className="text-xl">
          {title ?? t('signInPrompt.title')}
        </h2>
        <p className="text-muted">{message}</p>
        <div className="flex flex-col gap-2">
          <Link to="/login" className={buttonClass('primary')}>
            {t('common.logIn')}
          </Link>
          <Link to="/signup" className={buttonClass('secondary')}>
            {t('common.createAccount')}
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 font-semibold text-muted hover:text-navy"
          >
            {t('signInPrompt.notNow')}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default SignInPrompt
