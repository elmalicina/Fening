// "My lists" (/lists, ticket 11): every named list of the logged-in User,
// and a "New list" button. New lists get a name by themselves ("Unnamed
// list 1", "Unnamed list 2"...); renaming and deleting happen on the list's
// own page (/lists/:id).
// Guests see the same page with no lists; "New list" asks them to log in.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Button from '../components/Button'
import { SaveGuestListReminder } from '../components/SaveGuestList'
import SignInPrompt from '../components/SignInPrompt'
import { nextUnnamedName } from '../lib/listNames'
import { createList, loadLists, type NamedList } from '../lib/namedLists'
import { useSession } from '../lib/useSession'

type Loaded = { userId: string; lists: NamedList[]; failed: boolean }

function MyLists() {
  const navigate = useNavigate()
  const session = useSession() // undefined = still checking, null = Guest
  const userId = session?.user.id
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [showSignIn, setShowSignIn] = useState(false)

  // Load the lists once we know who is logged in.
  useEffect(() => {
    if (!userId) return
    let cancelled = false // ignore the answer if the page changed meanwhile
    loadLists().then(
      (lists) => {
        if (!cancelled) setLoaded({ userId, lists, failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ userId, lists: [], failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [userId])

  // Only show lists loaded for the person logged in now (not someone who just logged out).
  const current = loaded?.userId === userId ? loaded : null

  async function handleNewList() {
    // Guests cannot save lists: ask them to log in instead
    if (session === null) {
      setShowSignIn(true)
      return
    }
    if (!current || current.failed) return // the names must be known to pick the next number

    setCreating(true) // disables the button, so a double click makes only one list
    setCreateError(null)
    try {
      const list = await createList(nextUnnamedName(current.lists.map((list) => list.name)))
      navigate(`/lists/${list.id}`) // open the new list straight away
    } catch {
      setCreateError('Couldn’t create the list. Try again.')
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">My lists</h1>
          <p className="mt-1 text-sm text-muted">Saved to your account, on every device.</p>
        </div>
        <Button
          type="button"
          onClick={handleNewList}
          // for a User: wait until the lists are loaded
          disabled={creating || (session !== null && (!current || current.failed))}
        >
          {creating ? 'Creating…' : '+ New list'}
        </Button>
      </div>

      <SaveGuestListReminder />

      {createError && (
        <p role="alert" className="text-danger">
          {createError}
        </p>
      )}

      {session === null ? (
        <div className="flex flex-col items-start gap-3 border border-line bg-surface p-6">
          <p role="status">You have no saved lists. Log in to create lists that are kept on every device.</p>
          <Link to="/list" className="text-sm font-semibold text-blue hover:underline">
            Go to your temporary list ›
          </Link>
        </div>
      ) : !current ? (
        <p role="status" className="text-muted">
          Loading your lists…
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          Couldn’t load your lists. Try again later.
        </p>
      ) : current.lists.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-6">
          You have no lists yet. Click “New list”, or add a product in search and a list is made for you.
        </p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-surface">
          {current.lists.map((list) => (
            <li key={list.id}>
              <Link
                to={`/lists/${list.id}`}
                className="flex min-h-16 animate-rise items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-blue-wash"
              >
                <span className="min-w-0 font-heading text-lg font-semibold break-words">{list.name}</span>
                <span className="shrink-0 text-sm text-muted">
                  {list.itemCount === 1 ? '1 product' : `${list.itemCount} products`} ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <SignInPrompt
        open={showSignIn}
        onClose={() => setShowSignIn(false)}
        title="Log in to save lists"
        message="Named lists are saved to your account, so you need to log in or create an account first."
      />
    </div>
  )
}

export default MyLists
