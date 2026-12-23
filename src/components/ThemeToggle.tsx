// The sun/moon button in the header that switches light and dark mode.
// It shows what you will switch TO: a moon in light mode, a sun in dark mode.
import { useEffect, useState } from 'react'
import { useT } from '../lib/language'
import { applyTheme, currentTheme, saveTheme, savedTheme, watchSystemTheme, type Theme } from '../lib/theme'
import NavIcon from './NavIcon'

function ThemeToggle() {
  // index.html already set the mode, so start from what the page shows
  const [theme, setTheme] = useState<Theme>(currentTheme)
  const { t } = useT()

  // No saved choice yet: follow the browser setting when it changes
  useEffect(() => {
    return watchSystemTheme((systemTheme) => {
      if (savedTheme() !== null) return // a click already decided
      applyTheme(systemTheme)
      setTheme(systemTheme)
    })
  }, [])

  function handleClick() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    saveTheme(next)
    setTheme(next)
  }

  const label = theme === 'dark' ? t('theme.toLight') : t('theme.toDark')

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      title={label} // the same words as a tooltip for mouse users
      className="flex size-11 items-center justify-center text-muted transition hover:text-navy active:scale-90"
    >
      <NavIcon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  )
}

export default ThemeToggle
