import { setLanguage, useT, type Language } from '../lib/language'

const OPTIONS: { id: Language; short: string }[] = [
  { id: 'bs', short: 'BS' },
  { id: 'en', short: 'EN' },
]

function LanguageToggle() {
  const { language, t } = useT()

  return (
    <div role="group" aria-label={t('language.choose')} className="flex items-center text-sm font-bold">
      {OPTIONS.map((option, index) => (
        <span key={option.id} className="flex items-center">
          {index > 0 && (
            <span aria-hidden="true" className="text-line-strong">
              |
            </span>
          )}
          <button
            type="button"
            onClick={() => setLanguage(option.id)}
            aria-pressed={language === option.id}
            aria-label={t(option.id === 'bs' ? 'language.bs' : 'language.en')}
            title={t(option.id === 'bs' ? 'language.bs' : 'language.en')}
            lang={option.id}
            className="flex min-h-11 min-w-9 items-center justify-center text-muted transition-colors hover:text-navy aria-pressed:text-blue"
          >
            {option.short}
          </button>
        </span>
      ))}
    </div>
  )
}

export default LanguageToggle
