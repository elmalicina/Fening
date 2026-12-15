// The look of a button, as Tailwind classes.
// It is a plain function (not a component) so a <Link> can look like a
// button too: <Link to="/search" className={buttonClass('primary')}>.
export type ButtonVariant = 'primary' | 'secondary'

// min-h-11 = 44px: big enough to tap comfortably on a phone.
// Corners are square (see the radius tokens in index.css).
// active:scale-[0.97] makes the button "press in" a little when clicked;
// transition animates that and the colour change on hover.
const base =
  'inline-flex min-h-11 items-center justify-center gap-2 px-5 font-bold transition duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100'

const variants: Record<ButtonVariant, string> = {
  // the main action of a page: the logo blue. on-blue is white in light mode
  // and dark navy in dark mode, where the blue is lighter; both pass 4.5:1.
  primary: 'bg-blue text-on-blue hover:bg-blue-hover',
  // every other action: the page colour with a navy outline (light outline in dark mode)
  secondary: 'border-2 border-navy bg-surface text-navy hover:bg-page',
}

export function buttonClass(variant: ButtonVariant = 'primary') {
  return `${base} ${variants[variant]}`
}
