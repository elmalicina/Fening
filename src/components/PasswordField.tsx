import { useId, useState, type InputHTMLAttributes } from 'react'
import { useT } from '../lib/language'

type PasswordFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
  errors?: string[] // what is wrong with the value; empty = nothing wrong
}

// A password box with a "Show / Hide" button inside it, so people can check
// what they typed. It looks like TextField and shows errors the same way.
function PasswordField({ label, errors = [], className = '', ...props }: PasswordFieldProps) {
  const inputId = useId()
  const errorId = useId()
  const [visible, setVisible] = useState(false)
  const { t } = useT()
  const hasErrors = errors.length > 0

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="font-medium">
        {label}
      </label>
      {/* relative: the button is placed on top of the right end of the input */}
      <div className="relative">
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          aria-invalid={hasErrors}
          aria-describedby={hasErrors ? errorId : undefined}
          // pr-20: the typed text stops before the button
          className={`min-h-12 w-full border border-line-strong bg-surface pr-20 pl-3 text-navy transition-colors placeholder:text-muted focus:border-navy aria-invalid:border-danger ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((shown) => !shown)}
          aria-pressed={visible}
          aria-label={visible ? t('password.hideLabel') : t('password.showLabel')}
          className="absolute top-1/2 right-1 min-h-10 -translate-y-1/2 px-3 text-sm font-semibold text-blue hover:underline"
        >
          {visible ? t('password.hide') : t('password.show')}
        </button>
      </div>
      {errors.length === 1 && (
        <span id={errorId} role="alert" className="text-sm text-danger">
          {errors[0]}
        </span>
      )}
      {errors.length > 1 && (
        <ul id={errorId} role="alert" className="list-disc pl-5 text-sm text-danger">
          {errors.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PasswordField
