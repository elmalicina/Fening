// The home page. Guests and logged-in Users see different pages:
// - Guest: what Fening does and how to use it, step by step
// - User: a welcome, their latest search and the list they used last
// No prices here: prices are shown only on the Compare page.
import { displayName } from '../lib/displayName'
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import NavIcon, { type NavIconName } from '../components/NavIcon'
import { buttonClass } from '../lib/buttonClass'
import { MAIN_CATEGORIES, categoryName } from '../lib/categories'
import { findCurrentList, type NamedList } from '../lib/namedLists'
import { getRecentSearch, recentSearchLink } from '../lib/recentSearch'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'

function Home() {
  const session = useSession() // undefined = still checking, null = Guest

  // Still checking who is logged in: show nothing, so the wrong page never flashes
  if (session === undefined) return null
  return session ? <UserHome userId={session.user.id} email={displayName(session.user)} /> : <GuestHome />
}

// ---------------------------------------------------------------- Guest

// How to use Fening, shown to Guests. Icons instead of numbers.
const STEPS: { icon: NavIconName; title: string; text: string }[] = [
  {
    icon: 'search',
    title: 'Search and add',
    text: 'Find the exact products you buy and add them to your list. Prices stay hidden while you choose.',
  },
  {
    icon: 'compare',
    title: 'Compare stores',
    text: 'Fening adds up your whole list at Tropic, Amko and Bingo, side by side.',
  },
  {
    icon: 'store',
    title: 'Shop where it’s cheapest',
    text: 'Go to the cheapest store, or split the list across stores to save even more.',
  },
]

function GuestHome() {
  return (
    <div className="flex flex-col gap-14 lg:gap-20">
      {/* HERO: a pale panel with the big "FENING" word in the background */}
      <section className="relative overflow-hidden rounded-card border border-line bg-blue-wash">
        {/* decoration only, so screen readers skip it */}
        <p
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 font-heading text-[28vw] leading-none font-extrabold tracking-tighter whitespace-nowrap text-watermark select-none lg:text-[220px]"
        >
          FENING
        </p>

        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-14 text-center sm:px-10 lg:py-24">
          <p className="animate-rise rounded-full border border-line-strong bg-surface px-4 py-1 text-xs font-bold tracking-wider text-muted uppercase">
            Tropic · Amko · Bingo
          </p>
          <h1 className="animate-rise text-4xl leading-[1.05] font-extrabold sm:text-5xl lg:text-6xl [animation-delay:60ms]">
            Same groceries. <span className="text-blue">Lowest price.</span>
          </h1>
          <p className="animate-rise max-w-prose text-lg text-muted [animation-delay:120ms]">
            Fening compares grocery prices across supermarkets in Bosnia and Herzegovina, so you know where to shop
            before you leave home.
          </p>
          <SearchBar className="animate-rise w-full max-w-xl [animation-delay:180ms]" />
          <div className="animate-rise flex flex-wrap justify-center gap-3 [animation-delay:240ms]">
            <Link to="/list" className={buttonClass('secondary')}>
              My shopping list
            </Link>
            <Link to="/signup" className={buttonClass('secondary')}>
              Create an account
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS: three cards with icons */}
      <section aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="text-2xl sm:text-3xl">
          How Fening works
        </h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="flex animate-rise flex-col gap-3 rounded-card border border-line bg-surface p-6"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <span className="flex size-12 items-center justify-center rounded-card bg-blue-wash text-blue">
                <NavIcon name={step.icon} size="lg" />
              </span>
              <h3 className="text-xl">{step.title}</h3>
              <p className="text-muted">{step.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <CategoryTiles />

      {/* BANNER: create an account to keep lists */}
      <section className="flex flex-col gap-5 rounded-card bg-blue px-6 py-10 text-on-blue sm:px-10 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl sm:text-3xl">Keep your lists for next time</h2>
          <p className="mt-2 text-lg opacity-85">
            With a free account your lists are saved on every device, and you can have as many as you like.
          </p>
        </div>
        <Link
          to="/signup"
          className="inline-flex min-h-11 shrink-0 items-center justify-center self-start bg-surface px-5 font-bold text-navy transition hover:bg-page active:scale-[0.97] lg:self-auto"
        >
          Create a free account
        </Link>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------- User

type LastList = { userId: string; list: NamedList | null; failed: boolean }

function UserHome({ userId, email }: { userId: string; email: string }) {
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
        <div>
          <h1 className="text-3xl sm:text-4xl">Welcome back</h1>
          <p className="mt-1 text-muted">What are you shopping for today?</p>
        </div>
        <SearchBar className="w-full max-w-2xl" />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {/* LATEST SEARCH */}
        <section
          aria-labelledby="latest-search"
          className="flex animate-rise flex-col gap-3 rounded-card border border-line bg-surface p-6 [animation-delay:80ms]"
        >
          <h2 id="latest-search" className="flex items-center gap-2 text-sm font-bold tracking-wider text-muted uppercase">
            <NavIcon name="clock" /> Your latest search
          </h2>
          {recent ? (
            <>
              <p className="font-heading text-2xl font-semibold break-words">
                {recent.kind === 'text' ? `“${recent.value}”` : categoryName(recent.value)}
              </p>
              <Link to={recentSearchLink(recent)} className={`${buttonClass('secondary')} mt-auto self-start`}>
                Search again
              </Link>
            </>
          ) : (
            <p className="text-muted">Nothing yet. Your searches will show up here.</p>
          )}
        </section>

        {/* LAST USED LIST */}
        <section
          aria-labelledby="last-list"
          className="flex animate-rise flex-col gap-3 rounded-card border border-line bg-surface p-6 [animation-delay:160ms]"
        >
          <h2 id="last-list" className="flex items-center gap-2 text-sm font-bold tracking-wider text-muted uppercase">
            <NavIcon name="list" /> Your last list
          </h2>
          {!lastList ? (
            <p role="status" className="text-muted">
              Loading…
            </p>
          ) : lastList.failed ? (
            <p role="alert" className="text-danger">
              Couldn’t load your lists. Try again later.
            </p>
          ) : !lastList.list ? (
            <>
              <p className="text-muted">You have no lists yet. Add a product in search and a list is made for you.</p>
              <Link to="/search" className={`${buttonClass('primary')} mt-auto self-start`}>
                Search products
              </Link>
            </>
          ) : (
            <>
              <p className="font-heading text-2xl font-semibold break-words">{lastList.list.name}</p>
              <p className="text-muted">
                {lastList.list.itemCount === 1 ? '1 product' : `${lastList.list.itemCount} products`}
              </p>
              <div className="mt-auto flex flex-wrap gap-3">
                <Link to={`/lists/${lastList.list.id}`} className={buttonClass('secondary')}>
                  Open list
                </Link>
                {lastList.list.itemCount > 0 && (
                  <Link to={`/compare?list=${lastList.list.id}`} className={buttonClass('primary')}>
                    Compare stores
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
          Logged in as <span className="font-medium text-navy">{email}</span>
        </span>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="min-h-11 font-semibold text-blue hover:underline"
        >
          Log out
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

  function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('q')).trim()
    navigate(text ? `/search?q=${encodeURIComponent(text)}` : '/search')
  }

  return (
    <form
      onSubmit={handleSearch}
      role="search"
      // overflow-hidden keeps the blue button inside the rounded corners
      className={`flex overflow-hidden rounded-card border-2 border-navy bg-surface ${className}`}
    >
      <span aria-hidden="true" className="flex items-center pl-4 text-blue">
        <NavIcon name="search" />
      </span>
      <input
        type="search"
        name="q"
        aria-label="Search by product or brand"
        placeholder="Search mlijeko, brašno, kafa…"
        className="min-h-14 min-w-0 flex-1 bg-transparent px-3 text-lg outline-none placeholder:text-muted"
      />
      <button type="submit" className={`${buttonClass('primary')} min-h-14`}>
        Search
      </button>
    </form>
  )
}

// Rounded category tiles; each opens Search with that category
function CategoryTiles() {
  return (
    <section aria-labelledby="categories">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="categories" className="text-2xl sm:text-3xl">
          Browse categories
        </h2>
        <Link to="/search" className="font-bold text-blue hover:underline">
          Search all products →
        </Link>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {MAIN_CATEGORIES.map(({ id, name }, index) => (
          <li
            key={id}
            className="animate-rise"
            // each tile appears a little after the one before it
            style={{ animationDelay: `${index * 30}ms` }}
          >
            <Link
              to={`/search?group=${id}`}
              className="group flex min-h-20 flex-col justify-between rounded-card border border-line bg-surface p-4 transition hover:-translate-y-1 hover:border-blue"
            >
              <span className="font-heading text-lg font-semibold">{name}</span>
              <span aria-hidden="true" className="text-blue transition-transform group-hover:translate-x-1">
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
