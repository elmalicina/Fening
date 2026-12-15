import { useId, type InputHTMLAttributes } from 'react'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  errors?: string[] // what is wrong with the value; empty = nothing wrong
}

// A labelled input with its error messages right below it.
// aria-describedby links the errors to the input, so a screen reader
// reads them when the input gets focus.
function TextField({ label, errors = [], className = '', ...props }: TextFieldProps) {
  const errorId = useId()
  const hasErrors = errors.length > 0

  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-medium">{label}</span>
      <input
        aria-invalid={hasErrors}
        aria-describedby={hasErrors ? errorId : undefined}
        // square box; the border turns navy while you type in it
        className={`min-h-12 border border-line-strong bg-surface px-3 text-navy transition-colors placeholder:text-muted focus:border-navy aria-invalid:border-danger ${className}`}
        {...props}
      />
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
    </label>
  )
}

export default TextField
