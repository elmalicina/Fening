// The look of a button, as Tailwind classes.
// It is a plain function (not a component) so a <Link> can look like a
// button too: <Link to="/search" className={buttonClass('primary')}>.
export type ButtonVariant = 'primary' | 'secondary'

// min-h-11 = 44px: big enough to tap comfortably on a phone
const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60'

const variants: Record<ButtonVariant, string> = {
  // the main action of a page: navy, like the logo letters
  primary: 'bg-navy text-white hover:bg-navy/90',
  // every other action: white with a border
  secondary: 'border border-line-strong bg-surface text-navy hover:bg-page',
}

export function buttonClass(variant: ButtonVariant = 'primary') {
  return `${base} ${variants[variant]}`
}
