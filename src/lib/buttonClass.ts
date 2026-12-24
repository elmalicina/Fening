// The look of a button, as Tailwind classes.
// It is a plain function (not a component) so a <Link> can look like a
// button too: <Link to="/search" className={buttonClass('primary')}>.
export type ButtonVariant = 'primary' | 'secondary'

// min-h-11 = 44px: big enough to tap comfortably on a phone.
// rounded-full makes a pill shape.
// active:scale-[0.97] makes the button "press in" a little when clicked;
// hover:-translate-y-0.5 lifts it a little; transition animates all of this.
const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-bold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] disabled:hover:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100'

const variants: Record<ButtonVariant, string> = {
  // the main action of a page: dark blue with white text; in dark mode pale
  // blue with dark text. Both pass 4.5:1.
  primary: 'bg-blue text-on-blue hover:bg-blue-hover',
  // every other action: the page colour with a navy outline (light outline in dark mode)
  secondary: 'border-2 border-navy bg-surface text-navy hover:bg-page',
}

export function buttonClass(variant: ButtonVariant = 'primary') {
  return `${base} ${variants[variant]}`
}
