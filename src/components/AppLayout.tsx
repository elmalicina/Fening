import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { buttonClass } from '../lib/buttonClass'
import { useT } from '../lib/language'
import { useRole } from '../lib/useRole'
import { useSession } from '../lib/useSession'
import NavIcon, { type NavIconName } from './NavIcon'
import { SaveGuestListOffer } from './SaveGuestList'
import LanguageToggle from './LanguageToggle'
import ThemeToggle from './ThemeToggle'

type NavItem = { to: string; label: string; icon: NavIconName }

function useNavItems(): NavItem[] {
  const session = useSession()
  const role = useRole()
  const { t } = useT()

  const items: NavItem[] = [
    { to: '/', label: t('nav.home'), icon: 'home' },
    { to: '/search', label: t('nav.search'), icon: 'search' },
    { to: session ? '/lists' : '/list', label: t('nav.list'), icon: 'list' },
  ]
  if (session) items.push({ to: '/submissions', label: t('nav.submissions'), icon: 'store' })
  if (session) items.push({ to: '/profile', label: t('nav.profile'), icon: 'login' })
  if (session === null) items.push({ to: '/login', label: t('nav.login'), icon: 'login' })
  if (role === 'admin') items.push({ to: '/admin', label: t('nav.admin'), icon: 'admin' })
  return items
}

function AppLayout({ children }: { children: ReactNode }) {
  const items = useNavItems()
  const { t } = useT()
  const loginItem = items.find((item) => item.to === '/login')
  const pageItems = items.filter((item) => item !== loginItem)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bar backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 lg:h-[72px] lg:px-8">
          <Link to="/" aria-label={t('nav.logoLink')}>
            <img src="/logo-wordmark.png" alt="Fening" className="h-8 w-auto lg:h-10 dark:hidden" />
            <img src="/logo-wordmark-dark.png" alt="Fening" className="hidden h-8 w-auto lg:h-10 dark:block" />
          </Link>

          <div className="flex h-full items-center gap-2 lg:gap-6">
            <nav aria-label={t('nav.main')} className="hidden h-full lg:flex lg:items-center lg:gap-8">
              <ul className="flex h-full items-stretch gap-7">
                {pageItems.map((item) => (
                  <li key={item.to} className="flex">
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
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
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 lg:px-8 lg:pt-10 lg:pb-12">
        {children}
      </main>

      <SaveGuestListOffer />

      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bar backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-md justify-around">
          {items.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-1 border-t-[3px] text-xs whitespace-nowrap transition-colors ${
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
