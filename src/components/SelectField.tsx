// Labelled dropdowns, used by the new-product form (ticket 15) and the receipt
// page (ticket 17).
import { useId, type ReactNode } from 'react'
import { MAIN_CATEGORIES } from '../lib/categories'
import { UNITS } from '../lib/validation'

type FieldProps = { value: string; onChange: (value: string) => void; error?: string }

// What the unit codes mean, for the dropdown
const UNIT_NAMES: Record<string, string> = {
  g: 'g (grams)',
  kg: 'kg (kilograms)',
  ml: 'ml (millilitres)',
  l: 'l (litres)',
  kom: 'kom (pieces)',
}

// A labelled dropdown with its error right below it, styled like TextField.
function SelectField({
  label,
  value,
  onChange,
  error,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  children: ReactNode // the <option> elements
}) {
  const errorId = useId()
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-medium">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="min-h-12 cursor-pointer border border-line-strong bg-surface px-3 text-navy transition-colors focus:border-navy aria-invalid:border-danger"
      >
        {children}
      </select>
      {error && (
        <span id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </span>
      )}
    </label>
  )
}

// Every subcategory, grouped under its main category, also the ones with no
// products yet. The value is the category id.
export function CategoryField(props: FieldProps) {
  return (
    <SelectField label="Category" {...props}>
      <option value="">Choose a category</option>
      {MAIN_CATEGORIES.map((main) => (
        <optgroup key={main.id} label={main.name}>
          {main.subcategories.map((sub) => (
            <option key={sub.id} value={sub.category}>
              {sub.name}
            </option>
          ))}
        </optgroup>
      ))}
    </SelectField>
  )
}

export function UnitField(props: FieldProps) {
  return (
    <SelectField label="Unit" {...props}>
      <option value="">Choose</option>
      {UNITS.map((u) => (
        <option key={u} value={u}>
          {UNIT_NAMES[u]}
        </option>
      ))}
    </SelectField>
  )
}

export default SelectField
