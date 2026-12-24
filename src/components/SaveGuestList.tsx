// Ticket 12: after logging in, offers to save the temporary (Guest) list to the
// account as a named list.
// - SaveGuestListOffer: the window. It sits in AppLayout, so it can appear on
//   any page.
// - SaveGuestListReminder: the note on "My lists" after "Not now".
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { setCurrentListId } from '../lib/currentList'
import { nextUnnamedName } from '../lib/listNames'
import { createListWithItems, loadLists } from '../lib/namedLists'
import {
  forgetPostponedOffer,
  postponeOffer,
  showOfferAgain,
  useGuestList,
  useOfferPostponed,
} from '../lib/useGuestList'
import { useT } from '../lib/language'
import { useSession } from '../lib/useSession'
import { validateListName } from '../lib/validation'
import Button from './Button'
import TextField from './TextField'

export function SaveGuestListOffer() {
  const session = useSession() // undefined = still checking, null = Guest
  const { items } = useGuestList()
  const postponed = useOfferPostponed()

  // "Not now" lasts until logout: at the next login the offer comes back.
  useEffect(() => {
    if (session === null) forgetPostponedOffer()
  }, [session])

  if (!session || items.length === 0 || postponed) return null
  return <SaveDialog userId={session.user.id} />
}

// Only on the screen while the offer is open, so its fields start fresh each time.
function SaveDialog({ userId }: { userId: string }) {
  const navigate = useNavigate()
  const { items, clear } = useGuestList()
  const dialogRef = useRef<HTMLDialogElement>(null)
  // null = the User has not typed yet, so the suggested name is shown
  const [typedName, setTypedName] = useState<string | null>(null)
  const [suggestedName, setSuggestedName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const { language, t, tCount } = useT()
  const name = typedName ?? suggestedName

  // showModal() puts the window on top and dims the page behind it
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // Suggest the next free "Lista bez imena N"
  useEffect(() => {
    loadLists().then(
      (lists) => setSuggestedName(nextUnnamedName(lists.map((list) => list.name))),
      () => setSuggestedName(nextUnnamedName([])),
    )
  }, [])

  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateListName(name, language)
    if (problem) {
      setError(problem)
      return
    }

    setSaving(true) // disables the buttons, so a double click saves only once
    setError(null)
    try {
      const list = await createListWithItems(name, items)
      setCurrentListId(userId, list.id) // search now adds to this list
      navigate(`/lists/${list.id}`)
      clear() // only after a successful save; this also closes the window
    } catch {
      setError(t('saveList.failed'))
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      // Esc does the same as "Not now"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) postponeOffer()
      }}
      aria-labelledby="save-guest-list-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm animate-rise border-2 border-navy bg-surface p-0 text-navy backdrop:bg-navy/50 dark:backdrop:bg-black/60"
    >
      <form onSubmit={handleSave} noValidate className="flex flex-col gap-4 p-5">
        <h2 id="save-guest-list-title" className="text-xl">
          {t('saveList.title')}
        </h2>
        <p className="text-muted">{t('saveList.has', { products: tCount('home.productCount', items.length) })}</p>
        <TextField
          label={t('saveList.name')}
          value={name}
          onChange={(e) => setTypedName(e.target.value)}
          errors={error ? [error] : []}
        />
        <div className="flex flex-col gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? t('common.saving') : t('common.save')}
          </Button>
          <Button type="button" variant="secondary" disabled={saving} onClick={postponeOffer}>
            {t('signInPrompt.notNow')}
          </Button>
          <button
            type="button"
            disabled={saving}
            onClick={clear}
            className="min-h-11 font-semibold text-danger hover:underline"
          >
            {t('saveList.delete')}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export function SaveGuestListReminder() {
  const session = useSession()
  const { items } = useGuestList()
  const { t, tCount } = useT()

  if (!session || items.length === 0) return null

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-blue-wash p-5">
      <p>{t('saveList.notSaved', { products: tCount('home.productCount', items.length) })}</p>
      <Button type="button" variant="secondary" onClick={showOfferAgain}>
        {t('saveList.saveIt')}
      </Button>
    </div>
  )
}
