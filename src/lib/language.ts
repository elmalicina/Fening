import { useMemo, useSyncExternalStore } from 'react'
import type { MessageKey } from '../i18n/bs.ts'
import { translate, translateCount, type Language, type PluralKey, type Values } from './translate.ts'

export type { Language }

export const DEFAULT_LANGUAGE: Language = 'bs'

const STORAGE_KEY = 'fening.language'

function savedLanguage(): Language {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'en' || value === 'bs' ? value : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

let current: Language | null = null
const listeners = new Set<() => void>()

function getLanguage(): Language {
  current ??= savedLanguage()
  return current
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setLanguage(language: Language): void {
  current = language
  document.documentElement.lang = language
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {}
  listeners.forEach((listener) => listener())
}

export function useLanguage(): Language {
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
