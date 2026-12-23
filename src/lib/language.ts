// The language of the app: Bosnian by default, English as an option.
// The texts are in src/i18n/bs.ts and src/i18n/en.ts. A page gets them with
// useT(): const { t, tCount } = useT(); t('nav.home') gives "Početna".
//
// The choice is saved in this browser (like light/dark mode), so it stays
// after a reload. A small script in index.html sets <html lang> before the
// page is drawn; screen readers use it to read the words correctly.
import { useMemo, useSyncExternalStore } from 'react'
import type { MessageKey } from '../i18n/bs.ts'
import { translate, translateCount, type Language, type PluralKey, type Values } from './translate.ts'

export type { Language }

export const DEFAULT_LANGUAGE: Language = 'bs'

// The same name as in the script in index.html
const STORAGE_KEY = 'fening.language'

// ---------------------------------------------------------------- The saved choice

// The saved choice, or the default if there is none (or storage is blocked)
function savedLanguage(): Language {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'en' || value === 'bs' ? value : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

let current: Language | null = null // read from storage the first time it is needed
const listeners = new Set<() => void>()

function getLanguage(): Language {
  current ??= savedLanguage()
  return current
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Switches every page to the other language at once, and remembers it
export function setLanguage(language: Language): void {
  current = language
  document.documentElement.lang = language
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // storage blocked: the choice lasts until the page is closed
  }
  listeners.forEach((listener) => listener())
}

// ---------------------------------------------------------------- For pages

export function useLanguage(): Language {
  // every part of the page that uses it shows the new language at once
  return useSyncExternalStore(subscribe, getLanguage)
}

export function useT() {
  const language = useLanguage()
  return useMemo(
    () => ({
      language,
      t: (key: MessageKey, values?: Values) => translate(language, key, values),
      tCount: (key: PluralKey, count: number) => translateCount(language, key, count),
    }),
    [language],
  )
}
