export type ButtonVariant = 'primary' | 'secondary'

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-bold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] disabled:hover:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-blue text-on-blue hover:bg-blue-hover',
  secondary: 'border-2 border-navy bg-surface text-navy hover:bg-page',
}

export function buttonClass(variant: ButtonVariant = 'primary') {
  return `${base} ${variants[variant]}`
}
