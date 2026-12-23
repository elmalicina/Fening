// One named list (/lists/:id, ticket 11): its Products and quantities, and
// renaming or deleting the list. No prices, like the Guest list.
// Someone else's list (or one that does not exist) shows "not found":
// RLS in the database hides other people's lists completely.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { buttonClass } from '../lib/buttonClass'
import { setCurrentListId } from '../lib/currentList'
import { MAX_QUANTITY } from '../lib/guestList'
import {
  deleteList,
  getList,
  loadListItems,
  removeItemFromList,
  renameList,
  setItemQuantity,
  type NamedList as List,
  type NamedListItem,
} from '../lib/namedLists'
import { useSession } from '../lib/useSession'
import { validateListName } from '../lib/validation'
import { useT } from '../lib/language'
import { showListName } from '../lib/listNames'

// The look of the square − and + buttons (44px, easy to tap), as on the Guest list
const stepButton =
  'flex size-11 items-center justify-center border border-line-strong bg-surface text-lg font-bold transition hover:border-navy active:scale-95 disabled:cursor-not-allowed disabled:opacity-40'

type Loaded = { listId: number; list: List | null; items: NamedListItem[]; failed: boolean }

function NamedList() {
  const navigate = useNavigate()
  const listId = Number(useParams().id)
  const userId = useSession()?.user.id
  const { language, t } = useT()

  const [loaded, setLoaded] = useState<Loaded | null>(null)
  // Adding 1 to this loads the list again (after every change).
  const [reloadCount, setReloadCount] = useState(0)
  const [busy, setBusy] = useState(false) // a change is being saved
  const [actionError, setActionError] = useState<string | null>(null)

  // Renaming: null = not renaming right now
  const [newName, setNewName] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    // a broken address like /lists/abc loads nothing and shows "not found"
    const request = Number.isInteger(listId)
      ? Promise.all([getList(listId), loadListItems(listId, language)])
      : Promise.resolve([null, []] as const)
    request.then(
      ([list, items]) => {
        if (!cancelled) setLoaded({ listId, list, items: [...items], failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ listId, list: null, items: [], failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [listId, reloadCount, language])

  const current = loaded?.listId === listId ? loaded : null

  // The list opened last is the one search adds products to.
  const openedListId = current?.list?.id
  useEffect(() => {
    if (userId && openedListId) setCurrentListId(userId, openedListId)
  }, [userId, openedListId])

  // Saves one change, then loads the list again so the page shows what is
  // really in the database. Returns true when it worked.
  async function save(change: () => Promise<void>): Promise<boolean> {
    setBusy(true)
    setActionError(null)
    try {
      await change()
      setReloadCount((count) => count + 1)
      return true
    } catch {
      setActionError(t('list.saveFailed'))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleRename(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateListName(newName ?? '', language)
    setNameError(problem)
    if (problem) return
    // close the form only when it worked, so a failed name is not lost
    if (await save(() => renameList(listId, newName ?? ''))) setNewName(null)
  }

  async function handleDelete(list: List) {
    // window.confirm shows the browser's own "OK / Cancel" box
    if (!window.confirm(t('list.confirmDelete', { name: showListName(list.name, language) }))) return
    setBusy(true)
    try {
      await deleteList(list.id)
      navigate('/lists')
    } catch {
      setActionError(t('list.deleteFailed'))
      setBusy(false)
    }
  }

  if (!current)
    return (
      <p role="status" className="text-muted">
        {t('list.loading')}
      </p>
    )

  const { list, items, failed } = current

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link to="/lists" className="text-sm font-semibold text-blue hover:underline">
        {t('list.back')}
      </Link>

      {failed ? (
        <p role="alert" className="text-danger">
          {t('list.loadFailed')}
        </p>
      ) : !list ? (
        <p role="alert" className="text-danger">
          {t('list.notFound')}
        </p>
      ) : (
        <>
          {newName === null ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <h1 className="min-w-0 text-2xl break-words sm:text-3xl">{showListName(list.name, language)}</h1>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant="secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setNewName(showListName(list.name, language))
                    setNameError(null)
                  }}
                >
                  {t('list.rename')}
                </Button>
                {/* red outline: deleting is the one dangerous action on this page */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(list)}
                  className="inline-flex min-h-11 items-center justify-center border-2 border-danger bg-surface px-5 font-bold text-danger transition hover:bg-page active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {t('list.delete')}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleRename} className="flex flex-col gap-3 border border-line bg-surface p-4">
              <TextField
                label={t('saveList.name')}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                errors={nameError ? [nameError] : []}
                autoFocus
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={busy}>
                  {busy ? t('common.saving') : t('common.save')}
                </Button>
                <Button variant="secondary" type="button" disabled={busy} onClick={() => setNewName(null)}>
                  {t('common.cancel')}
                </Button>
              </div>
            </form>
          )}

          {actionError && (
            <p role="alert" className="text-danger">
              {actionError}
            </p>
          )}

          {items.length === 0 ? (
            <div className="flex flex-col items-start gap-4 border border-line bg-surface p-6">
              <p role="status">{t('list.empty')}</p>
              <Link to="/search" className={buttonClass('primary')}>
                {t('list.searchProducts')}
              </Link>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-line border border-line bg-surface">
                {items.map((item) => (
                  // phone: name above the buttons; wider screens: side by side
                  <li
                    key={item.productId}
                    // animate-rise: a new row slides in
                    className="flex animate-rise flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted">
                        {[item.brand, item.sizeLabel, item.variant].filter(Boolean).join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => save(() => setItemQuantity(list.id, item.productId, item.quantity - 1))}
                        disabled={busy || item.quantity <= 1}
                        aria-label={t('list.less', { name: item.name })}
                        className={stepButton}
                      >
                        −
                      </button>
                      <span aria-label={t('list.quantity')} className="w-8 text-center font-price font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => save(() => setItemQuantity(list.id, item.productId, item.quantity + 1))}
                        disabled={busy || item.quantity >= MAX_QUANTITY}
                        aria-label={t('list.more', { name: item.name })}
                        className={stepButton}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => save(() => removeItemFromList(list.id, item.productId))}
                        disabled={busy}
                        className="ml-auto min-h-11 px-2 text-sm font-semibold text-danger hover:underline disabled:opacity-40 sm:ml-4"
                      >
                        {t('list.remove')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-3">
                <Link to={`/compare?list=${list.id}`} className={buttonClass('primary')}>
                  {t('list.compare')}
                </Link>
                <Link to="/search" className={buttonClass('secondary')}>
                  {t('list.addMore')}
                </Link>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

export default NamedList
