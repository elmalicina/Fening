// Small line icons for the navigation. Round line ends match the logo.
// They are decorative (aria-hidden): the text label next to them is what
// a screen reader reads.
export type NavIconName =
  | 'home'
  | 'search'
  | 'list'
  | 'login'
  | 'admin'
  | 'sun'
  | 'moon'
  | 'compare'
  | 'store'
  | 'clock'

const paths: Record<NavIconName, string> = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2 5 5',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  login: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0',
  admin: 'M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6zm-3 9 2 2 4-4',
  // light/dark mode button
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  // home page steps and cards
  compare: 'M4 20V11M10 20V5M16 20v-6M2 20h20',
  store: 'M3 9 4.5 4h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v4l3 2',
}

// size: 'md' (20px) in the navigation, 'lg' (28px) on the home page cards
function NavIcon({ name, size = 'md' }: { name: NavIconName; size?: 'md' | 'lg' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={size === 'lg' ? 'size-7' : 'size-5'}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export default NavIcon
