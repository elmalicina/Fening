import { useSyncExternalStore } from 'react'
import type { LineDraft } from './receiptForm'
import { supabase } from './supabase'

export type ReceiptDraft = {
  photo: { file: Blob; url: string } | null
  form: { storeId: string; date: string; lines: LineDraft[] }
  readResult: string | null
  sending: boolean
  sendError: string | null
  sentCount: number
}

const EMPTY: ReceiptDraft = {
  photo: null,
  form: { storeId: '', date: '', lines: [] },
  readResult: null,
  sending: false,
  sendError: null,
  sentCount: 0,
}

let draft = EMPTY
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getDraft = () => draft

export function changeDraft(changes: Partial<ReceiptDraft>) {
  const old = draft
  draft = { ...old, ...changes }
  if (old.photo && old.photo !== draft.photo) URL.revokeObjectURL(old.photo.url)

  const hasWork = draft.photo !== null || draft.form.lines.length > 0
  if (hasWork) window.addEventListener('beforeunload', askBeforeLeaving)
  else window.removeEventListener('beforeunload', askBeforeLeaving)

  listeners.forEach((listener) => listener())
}

function askBeforeLeaving(event: BeforeUnloadEvent) {
  event.preventDefault()
}

export function changeForm(change: (old: ReceiptDraft['form']) => ReceiptDraft['form']) {
  changeDraft({ form: change(draft.form) })
}

export function setDraftPhoto(file: Blob) {
  changeDraft({ photo: { file, url: URL.createObjectURL(file) } })
}

export function clearDraft() {
  changeDraft(EMPTY)
}

export function useReceiptDraft(): ReceiptDraft {
  return useSyncExternalStore(subscribe, getDraft)
}

let ownerId: string | null = null
supabase.auth.onAuthStateChange((_event, session) => {
  const userId = session?.user.id ?? null
  if (userId === ownerId) return
  ownerId = userId
  clearDraft()
})
