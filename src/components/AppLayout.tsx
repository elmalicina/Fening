import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { buttonClass } from '../lib/buttonClass'
import { useRole } from '../lib/useRole'
import { useSession } from '../lib/useSession'
import NavIcon, { type NavIconName } from './NavIcon'
import { SaveGuestListOffer } from './SaveGuestList'
import ThemeToggle from './ThemeToggle'

type NavItem = { to: string; label: string; icon: NavIconName }

// Which links to show depends on who is using the app.
// Only pages that exist are listed.
function useNavItems(): NavItem[] {
  const session = useSession()
  const role = useRole()

  const items: NavItem[] = [
    { to: '/', label: 'Home', icon: 'home' },
    { to: '/search', label: 'Search', icon: 'search' },
    // Users: their named lists; Guests: the one list kept in the browser
    { to: session ? '/lists' : '/list', label: 'List', icon: 'list' },
  ]
  // Users: the prices they submitted (ticket 14)
  if (session) items.push({ to: '/submissions', label: 'Submissions', icon: 'store' })
  // Users: their profile, with the username and Log out
  if (session) items.push({ to: '/profile', label: 'Profile', icon: 'login' })
  if (session === null) items.push({ to: '/login', label: 'Log in', icon: 'login' })
  if (role === 'admin') items.push({ to: '/admin', label: 'Admin', icon: 'admin' })
  return items
}

// The frame around every page:
// - phone and tablet: logo at the top, navigation as a bar at the bottom
//   (easy to reach with a thumb)
// - desktop (lg = 1024px and wider): logo and navigation together at the top
function AppLayout({ children }: { children: ReactNode }) {
  const items = useNavItems()
  // On desktop "Log in" is shown as a blue button at the end, not as a link
  const loginItem = items.find((item) => item.to === '/login')
  const pageItems = items.filter((item) => item !== loginItem)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 lg:h-[72px] lg:px-8">
          <Link to="/" aria-label="Fening home">
            {/* the logo letters are navy, so in dark mode they are shown white */}
            <img src="/logo-wordmark.png" alt="Fening" className="h-7 w-auto lg:h-8 dark:brightness-0 dark:invert" />
          </Link>

          <div className="flex h-full items-center gap-4 lg:gap-6">
            <nav aria-label="Main" className="hidden h-full lg:flex lg:items-center lg:gap-8">
              <ul className="flex h-full items-stretch gap-7">
                {pageItems.map((item) => (
                  <li key={item.to} className="flex">
                    <NavLink
                      to={item.to}
                      end={item.to === '/'} // "/" is active only on the home page itself
                      // The active page gets a blue line along the bottom of the
                      // header. Other links get a grey line on hover. The line is
                      // always there (transparent), so the text never jumps.
                      className={({ isActive }) =>
                        `flex items-center border-y-2 border-t-transparent font-semibold transition-colors ${
                          isActive
                            ? 'border-b-blue text-navy'
                            : 'border-b-transparent text-muted hover:border-b-line-strong hover:text-navy'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
              {loginItem && (
                <NavLink to={loginItem.to} className={buttonClass('primary')}>
                  {loginItem.label}
                </NavLink>
              )}
            </nav>
            {/* light/dark mode: on every screen size, also on phones */}
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* pb-24 keeps the content above the bottom bar on phones */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 lg:px-8 lg:pt-10 lg:pb-12">
        {children}
      </main>

      {/* ticket 12: after login, offer to save the temporary list */}
      <SaveGuestListOffer />

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-md justify-around">
          {items.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.to === '/'}
                // The active tab gets a blue line along its top edge
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-1 border-t-[3px] text-xs transition-colors ${
                    isActive ? 'border-blue font-bold text-blue' : 'border-transparent font-medium text-muted'
                  }`
                }
              >
                <NavIcon name={item.icon} />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export default AppLayout
