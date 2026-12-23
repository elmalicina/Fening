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

// A small window over the page that asks a Guest to log in or sign up.
// It uses the browser's own <dialog> element: showModal() puts it on top,
// dims the page behind it, keeps the keyboard inside it, and closes it on Esc.
function SignInPrompt({ open, onClose, title, message }: SignInPromptProps) {
  const { t } = useT()
  const dialogRef = useRef<HTMLDialogElement>(null)

  // React says whether it should be open; the <dialog> itself is opened and
  // closed with its own functions.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      // Esc: tell the page straight away, and let the effect above close the
      // dialog. (If the browser closed it by itself, it would only say so a
      // moment later, and a button clicked in between would not reopen it.)
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // any other way it gets closed: pass it on only if it is really still
      // closed (a late message must not close a window opened again since)
      onClose={() => {
        if (!dialogRef.current?.open) onClose()
      }}
      // a click on the dimmed area (the dialog itself, not its content) closes it
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      aria-labelledby="sign-in-prompt-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm animate-rise border-2 border-navy bg-surface p-0 text-navy backdrop:bg-navy/50 dark:backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-4 p-6">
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
            // tell the page straight away; the effect above then closes the dialog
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
