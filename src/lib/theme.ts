// Light and dark mode.
// The mode is a data-theme attribute on <html> ("light" or "dark");
// index.css gives the colour tokens dark values when it is "dark".
// A small script in index.html sets it before the page is drawn.
//
// Until the person clicks the sun/moon button, the browser's own setting
// decides. After a click their choice is saved in this browser and wins.

export type Theme = 'light' | 'dark'

// The same name as in the script in index.html
const STORAGE_KEY = 'fening.theme'

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

// The choice saved by a click, or null if there is none (or storage is blocked)
export function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

export function systemTheme(): Theme {
  return systemDark().matches ? 'dark' : 'light'
}

// The mode the page shows right now
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Storage is blocked: the mode still changes, it is just not remembered.
  }
}

// Calls onChange when the browser setting changes (for example the computer
// switches to dark mode in the evening). Returns a function that stops it.
export function watchSystemTheme(onChange: (theme: Theme) => void): () => void {
  const query = systemDark()
  const listener = () => onChange(query.matches ? 'dark' : 'light')
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}
