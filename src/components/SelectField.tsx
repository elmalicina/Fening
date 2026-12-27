import { useId, type ReactNode } from 'react'
import { MAIN_CATEGORIES, localName } from '../lib/categories'
import { useLanguage, useT } from '../lib/language'
import { UNITS } from '../lib/validation'

type FieldProps = { value: string; onChange: (value: string) => void; error?: string }

const UNIT_NAMES = { g: 'unit.g', kg: 'unit.kg', ml: 'unit.ml', l: 'unit.l', kom: 'unit.kom' } as const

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
  children: ReactNode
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
        className="min-h-12 cursor-pointer border border-line-strong bg-surface px-4 text-navy transition-colors focus:border-navy aria-invalid:border-danger"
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

export function CategoryField(props: FieldProps) {
  const language = useLanguage()
  const { t } = useT()
  return (
    <SelectField label={t('select.category')} {...props}>
      <option value="">{t('select.chooseCategory')}</option>
      {MAIN_CATEGORIES.map((main) => (
        <optgroup key={main.id} label={localName(main, language)}>
          {main.subcategories.map((sub) => (
            <option key={sub.id} value={sub.category}>
              {localName(sub, language)}
            </option>
          ))}
        </optgroup>
      ))}
    </SelectField>
  )
}

export function UnitField(props: FieldProps) {
  const { t } = useT()
  return (
    <SelectField label={t('select.unit')} {...props}>
      <option value="">{t('select.choose')}</option>
      {UNITS.map((u) => (
        <option key={u} value={u}>
          {t(UNIT_NAMES[u])}
        </option>
      ))}
    </SelectField>
  )
}

export default SelectField
