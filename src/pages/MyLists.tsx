import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Button from '../components/Button'
import { SaveGuestListReminder } from '../components/SaveGuestList'
import Mascot from '../components/Mascot'
import SignInPrompt from '../components/SignInPrompt'
import { nextUnnamedName, showListName } from '../lib/listNames'
import { createList, loadLists, type NamedList } from '../lib/namedLists'
import { useSession } from '../lib/useSession'
import { useT } from '../lib/language'

type Loaded = { userId: string; lists: NamedList[]; failed: boolean }

function MyLists() {
  const navigate = useNavigate()
  const session = useSession()
  const userId = session?.user.id
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [showSignIn, setShowSignIn] = useState(false)
  const { language, t, tCount } = useT()

  useEffect(() => {
    if (!userId) return
    let cancelled = false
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

  const current = loaded?.userId === userId ? loaded : null

  async function handleNewList() {
    if (session === null) {
      setShowSignIn(true)
      return
    }
    if (!current || current.failed) return

    setCreating(true)
    setCreateError(null)
    try {
      const list = await createList(nextUnnamedName(current.lists.map((list) => list.name)))
      navigate(`/lists/${list.id}`)
    } catch {
      setCreateError(t('myLists.createFailed'))
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">{t('myLists.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('myLists.saved')}</p>
        </div>
        <Button
          type="button"
          onClick={handleNewList}
          disabled={creating || (session !== null && (!current || current.failed))}
        >
          {creating ? t('signup.creating') : t('list.newList')}
        </Button>
      </div>

      <SaveGuestListReminder />

      {createError && (
        <p role="alert" className="text-danger">
          {createError}
        </p>
      )}

      {session === null ? (
        <div>
          <Mascot pose="list" className="ml-6 h-28" />
          <div className="flex flex-col items-start gap-3 border border-line bg-surface p-5">
            <p role="status">{t('myLists.noSavedGuest')}</p>
            <Link to="/list" className="text-sm font-semibold text-blue hover:underline">
              {t('myLists.toTemporary')}
            </Link>
          </div>
        </div>
      ) : !current ? (
        <p role="status" className="text-muted">
          {t('myLists.loading')}
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          {t('myLists.loadFailed')}
        </p>
      ) : current.lists.length === 0 ? (
        <div>
          <Mascot pose="list" className="ml-6 h-28" />
          <p role="status" className="border border-line bg-surface p-5">
            {t('myLists.none')}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line border border-line bg-surface">
          {current.lists.map((list) => (
            <li key={list.id}>
              <Link
                to={`/lists/${list.id}`}
                className="flex min-h-16 animate-rise items-center justify-between gap-3 p-5 transition-colors hover:bg-blue-wash"
              >
                <span className="min-w-0 font-heading text-lg font-semibold break-words">{showListName(list.name, language)}</span>
                <span className="shrink-0 text-sm text-muted">
                  {tCount('home.productCount', list.itemCount)} ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <SignInPrompt
        open={showSignIn}
        onClose={() => setShowSignIn(false)}
        title={t('myLists.signInTitle')}
        message={t('myLists.signInText')}
      />
    </div>
  )
}

export default MyLists
