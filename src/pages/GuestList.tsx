// The Guest list page (/list): the Products chosen in search, with
// quantities. No prices are shown here on purpose: Products are chosen
// first, and prices are compared later for the whole list.
//
// Guests see "New list" and "Rename" like a User would, but only Users can
// have named lists, so both buttons ask the Guest to log in (ticket 11).
import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import Mascot from '../components/Mascot'
import SignInPrompt from '../components/SignInPrompt'
import type { MessageKey } from '../i18n/bs'
import { buttonClass } from '../lib/buttonClass'
import { MAX_QUANTITY } from '../lib/guestList'
import { useGuestList } from '../lib/useGuestList'
import { useSession } from '../lib/useSession'
import { useT } from '../lib/language'

// What the sign-in window says, for each button
const PROMPTS: Record<'newList' | 'rename', { title: MessageKey; message: MessageKey }> = {
  newList: { title: 'guestList.newListTitle', message: 'guestList.newListText' },
  rename: { title: 'guestList.renameTitle', message: 'guestList.renameText' },
}

// The look of the square − and + buttons (44px, easy to tap)
const stepButton =
  'flex size-11 items-center justify-center border border-line-strong bg-surface text-lg font-bold transition hover:border-navy active:scale-95 disabled:cursor-not-allowed disabled:opacity-40'

function GuestList() {
  const { items, changeQuantity, remove } = useGuestList()
  const session = useSession() // null = Guest
  const { t } = useT()
  // which sign-in window is open (null = none)
  const [prompt, setPrompt] = useState<keyof typeof PROMPTS | null>(null)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">{t('guestList.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('guestList.temporary')}</p>
        </div>
        {/* only for Guests: a logged-in User has the real buttons on their own lists */}
        {session === null && (
          <div className="flex gap-2">
            <Button variant="secondary" type="button" onClick={() => setPrompt('rename')}>
              {t('list.rename')}
            </Button>
            <Button type="button" onClick={() => setPrompt('newList')}>
              {t('list.newList')}
            </Button>
          </div>
        )}
      </div>

      <SignInPrompt
        open={prompt !== null}
        onClose={() => setPrompt(null)}
        title={prompt ? t(PROMPTS[prompt].title) : ''}
        message={prompt ? t(PROMPTS[prompt].message) : ''}
      />

      {/* The Guest list is deleted when the tab closes (sessionStorage) */}
      {items.length > 0 && (
        <div
          role="note"
          className="flex flex-col gap-3 border border-blue bg-blue-wash p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm">
            <span className="font-semibold">{t('guestList.willDelete')}</span> {t('guestList.toSave')}
          </p>
          <div className="flex shrink-0 gap-2">
            <Link to="/login" className={buttonClass('primary')}>
              {t('common.logIn')}
            </Link>
            <Link to="/signup" className={buttonClass('secondary')}>
              {t('signup.submit')}
            </Link>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div>
          <Mascot pose="list" className="ml-6 h-28" />
          <div className="flex flex-col items-start gap-4 border border-line bg-surface p-5">
            <p role="status">{t('guestList.empty')}</p>
            <Link to="/search" className={buttonClass('primary')}>
              {t('list.searchProducts')}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-line border border-line bg-surface">
            {items.map((item) => (
              // phone: name above the buttons; wider screens: side by side
              <li
                key={item.productId}
                // animate-rise: a new row slides in
                className="flex animate-rise flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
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
                    onClick={() => changeQuantity(item.productId, item.quantity - 1)}
                    disabled={item.quantity <= 1}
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
                    onClick={() => changeQuantity(item.productId, item.quantity + 1)}
                    disabled={item.quantity >= MAX_QUANTITY}
                    aria-label={t('list.more', { name: item.name })}
                    className={stepButton}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.productId)}
                    className="ml-auto min-h-11 px-2 text-sm font-semibold text-danger hover:underline sm:ml-4"
                  >
                    {t('list.remove')}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3">
            <Link to="/compare" className={buttonClass('primary')}>
              {t('list.compare')}
            </Link>
            <Link to="/search" className={buttonClass('secondary')}>
              {t('list.addMore')}
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

export default GuestList
