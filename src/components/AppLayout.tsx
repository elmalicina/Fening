import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { useRole } from '../lib/useRole'
import { useSession } from '../lib/useSession'
import NavIcon, { type NavIconName } from './NavIcon'

type NavItem = { to: string; label: string; icon: NavIconName }

// Which links to show depends on who is using the app.
// Only pages that exist are listed: Submit comes with its ticket.
function useNavItems(): NavItem[] {
  const session = useSession()
  const role = useRole()

  const items: NavItem[] = [
    { to: '/', label: 'Home', icon: 'home' },
    { to: '/search', label: 'Search', icon: 'search' },
    // Users: their named lists; Guests: the one list kept in the browser
    { to: session ? '/lists' : '/list', label: 'List', icon: 'list' },
  ]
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

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 lg:h-16 lg:px-8">
          <Link to="/" aria-label="Fening home" className="rounded-md">
            <img src="/logo-wordmark.png" alt="Fening" className="h-7 w-auto lg:h-8" />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'} // "/" is active only on the home page itself
                    className={({ isActive }) =>
                      `rounded-lg px-3 py-2 font-medium transition-colors ${
                        isActive ? 'text-blue' : 'text-muted hover:text-navy'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {/* pb-24 keeps the content above the bottom bar on phones */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 lg:px-8 lg:pt-10 lg:pb-12">
        {children}
      </main>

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
                className={({ isActive }) =>
                  `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${
                    isActive ? 'text-blue' : 'text-muted'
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
