import { useEffect, useState } from 'react'
import { useT } from '../lib/language'
import { applyTheme, currentTheme, saveTheme, savedTheme, watchSystemTheme, type Theme } from '../lib/theme'
import NavIcon from './NavIcon'

function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(currentTheme)
  const { t } = useT()

  useEffect(() => {
    return watchSystemTheme((systemTheme) => {
      if (savedTheme() !== null) return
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
      title={label}
      className="flex size-11 items-center justify-center text-muted transition hover:text-navy active:scale-90"
    >
      <NavIcon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  )
}

export default ThemeToggle
