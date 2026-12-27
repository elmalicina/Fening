import type { Language } from './translate.ts'

const PREFIX = 'Lista bez imena '

export function nextUnnamedName(existingNames: string[]): string {
  let highest = 0
  for (const name of existingNames) {
    const match = name.trim().match(/^(?:Lista bez imena|Unnamed list) (\d+)$/)
    if (match) highest = Math.max(highest, Number(match[1]))
  }
  return `${PREFIX}${highest + 1}`
}

export function showListName(name: string, language: Language): string {
  const match = name.trim().match(/^(?:Lista bez imena|Unnamed list) (\d+)$/)
  if (!match) return name
  return language === 'bs' ? `Lista bez imena ${match[1]}` : `Unnamed list ${match[1]}`
}
