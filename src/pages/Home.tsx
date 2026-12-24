// The home page. Guests and logged-in Users see different pages:
// - Guest: what Fening does and how to use it, step by step
// - User: a welcome, their latest search and the list they used last
// No prices here: prices are shown only on the Compare page.
import { displayName } from '../lib/displayName'
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import Mascot from '../components/Mascot'
import NavIcon, { type NavIconName } from '../components/NavIcon'
import type { MessageKey } from '../i18n/bs'
import { buttonClass } from '../lib/buttonClass'
import { MAIN_CATEGORIES, categoryName, localName } from '../lib/categories'
import { useT } from '../lib/language'
import { findCurrentList, type NamedList } from '../lib/namedLists'
import { getRecentSearch, recentSearchLink } from '../lib/recentSearch'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'
import { showListName } from '../lib/listNames'

function Home() {
  const session = useSession() // undefined = still checking, null = Guest

  // Still checking who is logged in: show nothing, so the wrong page never flashes
  if (session === undefined) return null
  return session ? <UserHome userId={session.user.id} email={displayName(session.user)} /> : <GuestHome />
}

// ---------------------------------------------------------------- Guest

// How to use Fening, shown to Guests. Icons instead of numbers.
// The texts are in src/i18n (home.step1.title and so on).
const STEPS: { icon: NavIconName; title: MessageKey; text: MessageKey }[] = [
  { icon: 'search', title: 'home.step1.title', text: 'home.step1.text' },
  { icon: 'compare', title: 'home.step2.title', text: 'home.step2.text' },
  { icon: 'store', title: 'home.step3.title', text: 'home.step3.text' },
]

// The accent colours, used in turn for icons and arrows (see index.css)
const ACCENTS = ['text-blue', 'text-coral', 'text-best']

function GuestHome() {
  const { t } = useT()
  return (
    <div className="flex flex-col gap-14 lg:gap-20">
      {/* HERO: a pale panel with the big "FENING" word in the background */}
      <section className="relative overflow-hidden rounded-card border border-line bg-hero backdrop-blur-sm">
        {/* decoration only, so screen readers skip it */}
        <p
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 font-heading text-[28vw] leading-none font-extrabold tracking-tighter whitespace-nowrap text-watermark select-none lg:text-[220px]"
        >
          FENING
        </p>

        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 p-6 text-center sm:p-10">
          <Mascot pose="wave" float className="h-36 sm:h-44" />
          <p className="animate-rise rounded-full border border-line-strong bg-surface px-4 py-1 text-xs font-bold tracking-wider text-muted uppercase">
            Tropic · Amko · Bingo
          </p>
          <h1 className="animate-rise text-4xl leading-[1.05] font-extrabold sm:text-5xl lg:text-6xl [animation-delay:60ms]">
            {t('home.heroTitle')} <span className="text-blue">{t('home.heroTitleHighlight')}</span>
          </h1>
          <p className="animate-rise max-w-prose text-lg text-muted [animation-delay:120ms]">
            {t('home.heroText')}
          </p>
          <SearchBar className="animate-rise w-full max-w-xl [animation-delay:180ms]" />
          <div className="animate-rise flex flex-wrap justify-center gap-3 [animation-delay:240ms]">
            <Link to="/list" className={buttonClass('secondary')}>
              {t('home.myList')}
            </Link>
            <Link to="/signup" className={buttonClass('secondary')}>
              {t('home.createAccount')}
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS: three cards with icons */}
      <section aria-labelledby="how-it-works">
        <div className="flex items-end justify-between gap-4">
          <h2 id="how-it-works" className="pb-6 text-2xl sm:text-3xl">
            {t('home.howItWorks')}
          </h2>
          {/* stands on the top edge of the cards */}
          <Mascot pose="idea" className="mr-4 h-24 sm:h-32" />
        </div>
        <ul className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="group flex animate-rise flex-col gap-3 rounded-card border border-line bg-surface p-5 transition duration-200 hover:-translate-y-1 hover:border-blue"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <span className={`flex size-12 items-center justify-center rounded-card bg-blue-wash transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6 ${ACCENTS[index % ACCENTS.length]}`}>
                <NavIcon name={step.icon} size="lg" />
              </span>
              <h3 className="text-xl">{t(step.title)}</h3>
              <p className="text-muted">{t(step.text)}</p>
            </li>
          ))}
        </ul>
      </section>

      <CategoryTiles />

      {/* BANNER: create an account to keep lists */}
      <div>
        {/* looks over the top edge of the banner */}
        <Mascot pose="peek" className="-mb-1 ml-8 h-20 sm:h-24" />
        <section className="flex flex-col gap-5 rounded-card bg-banner p-6 text-on-banner sm:p-10 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl">{t('home.keepListsTitle')}</h2>
            <p className="mt-2 text-lg">{t('home.keepListsText')}</p>
          </div>
          <Link
            to="/signup"
            className="inline-flex min-h-11 shrink-0 items-center justify-center self-start rounded-full bg-on-banner px-5 font-bold text-banner transition hover:-translate-y-0.5 hover:opacity-90 active:scale-[0.97] lg:self-auto"
          >
            {t('home.createFreeAccount')}
          </Link>
        </section>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- User

type LastList = { userId: string; list: NamedList | null; failed: boolean }

function UserHome({ userId, email }: { userId: string; email: string }) {
  const { t, tCount, language } = useT()
  // The latest search is kept in this browser; read it when the page opens
  const [recent] = useState(() => getRecentSearch(userId))

  // The list the User used last (the same one Search adds to)
  const [loaded, setLoaded] = useState<LastList | null>(null)
  useEffect(() => {
    let cancelled = false // ignore the answer if the page changed meanwhile
    findCurrentList(userId).then(
      (list) => {
        if (!cancelled) setLoaded({ userId, list, failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ userId, list: null, failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [userId])
  const lastList = loaded?.userId === userId ? loaded : null

  return (
    <div className="flex flex-col gap-10 lg:gap-14">
      <section className="flex animate-rise flex-col gap-5">
        <div className="flex items-center gap-4">
          <Mascot pose="wave" float className="h-24 sm:h-32" />
          <div>
            <h1 className="text-3xl sm:text-4xl">{t('home.welcome')}</h1>
            <p className="mt-1 text-muted">{t('home.whatToday')}</p>
          </div>
        </div>
        <SearchBar className="w-full max-w-2xl" />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {/* LATEST SEARCH */}
        <section
          aria-labelledby="latest-search"
          className="flex animate-rise flex-col gap-3 rounded-card border border-line bg-surface p-5 [animation-delay:80ms]"
        >
          <h2 id="latest-search" className="flex items-center gap-2 text-sm font-bold tracking-wider text-muted uppercase">
            <NavIcon name="clock" /> {t('home.latestSearch')}
          </h2>
          {recent ? (
            <>
              <p className="font-heading text-2xl font-semibold break-words">
                {recent.kind === 'text' ? `“${recent.value}”` : categoryName(recent.value, language)}
              </p>
              <Link to={recentSearchLink(recent)} className={`${buttonClass('secondary')} mt-auto self-start`}>
                {t('home.searchAgain')}
              </Link>
            </>
          ) : (
            <p className="text-muted">{t('home.noSearchYet')}</p>
          )}
        </section>

        {/* LAST USED LIST */}
        <section
          aria-labelledby="last-list"
          className="flex animate-rise flex-col gap-3 rounded-card border border-line bg-surface p-5 [animation-delay:160ms]"
        >
          <h2 id="last-list" className="flex items-center gap-2 text-sm font-bold tracking-wider text-muted uppercase">
            <NavIcon name="list" /> {t('home.lastList')}
          </h2>
          {!lastList ? (
            <p role="status" className="text-muted">
              {t('home.loading')}
            </p>
          ) : lastList.failed ? (
            <p role="alert" className="text-danger">
              {t('home.listsFailed')}
            </p>
          ) : !lastList.list ? (
            <>
              <p className="text-muted">{t('home.noListsYet')}</p>
              <Link to="/search" className={`${buttonClass('primary')} mt-auto self-start`}>
                {t('home.searchProducts')}
              </Link>
            </>
          ) : (
            <>
              <p className="font-heading text-2xl font-semibold break-words">{showListName(lastList.list.name, language)}</p>
              <p className="text-muted">{tCount('home.productCount', lastList.list.itemCount)}</p>
              <div className="mt-auto flex flex-wrap gap-3">
                <Link to={`/lists/${lastList.list.id}`} className={buttonClass('secondary')}>
                  {t('home.openList')}
                </Link>
                {lastList.list.itemCount > 0 && (
                  <Link to={`/compare?list=${lastList.list.id}`} className={buttonClass('primary')}>
                    {t('home.compareStores')}
                  </Link>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <CategoryTiles />

      {/* Who is logged in, and the way out */}
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span>
          {t('home.loggedInAs')} <span className="font-medium text-navy">{email}</span>
        </span>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="min-h-11 font-semibold text-blue hover:underline"
        >
          {t('home.logOut')}
        </button>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- Shared

// The rounded search box. It opens the Search page with the words in the
// address, the same address the Search page itself uses (/search?q=milk).
function SearchBar({ className = '' }: { className?: string }) {
  const navigate = useNavigate()
  const { t } = useT()

  function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('q')).trim()
    navigate(text ? `/search?q=${encodeURIComponent(text)}` : '/search')
  }

  return (
    <form
      onSubmit={handleSearch}
      role="search"
      // a pill shape; p-1 leaves a small gap around the button, which is a pill too
      className={`flex rounded-full border-2 border-navy bg-surface p-1 ${className}`}
    >
      <span aria-hidden="true" className="flex items-center pl-4 text-blue">
        <NavIcon name="search" />
      </span>
      <input
        type="search"
        name="q"
        aria-label={t('home.searchLabel')}
        placeholder={t('home.searchPlaceholder')}
        className="min-h-12 min-w-0 flex-1 bg-transparent px-3 text-lg outline-none placeholder:text-muted"
      />
      <button type="submit" className={`${buttonClass('primary')} min-h-12`}>
        {t('home.searchButton')}
      </button>
    </form>
  )
}

// Rounded category tiles; each opens Search with that category
function CategoryTiles() {
  const { t, language } = useT()
  return (
    <section aria-labelledby="categories">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="categories" className="text-2xl sm:text-3xl">
          {t('home.categories')}
        </h2>
        <Link to="/search" className="font-bold text-blue hover:underline">
          {t('home.searchAll')}
        </Link>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {MAIN_CATEGORIES.map((category, index) => (
          <li
            key={category.id}
            className="animate-rise"
            // each tile appears a little after the one before it
            style={{ animationDelay: `${index * 30}ms` }}
          >
            <Link
              to={`/search?group=${category.id}`}
              className="group flex h-full min-h-20 flex-col justify-between rounded-card border border-line bg-surface p-5 transition hover:-translate-y-1 hover:border-blue"
            >
              <span className="font-heading text-lg font-semibold">{localName(category, language)}</span>
              <span aria-hidden="true" className={`transition-transform group-hover:translate-x-1 ${ACCENTS[index % ACCENTS.length]}`}>
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Home
