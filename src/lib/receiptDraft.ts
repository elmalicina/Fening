// Ticket 17: the receipt a User is working on, before it is sent.
//
// It is kept here, outside the page, because React forgets everything inside
// a page when the User opens another one. So they can look something up in
// Search and come back to the same photo and lines.
//
// It is only in the memory of this browser tab: a reload or closing the tab
// clears it, and no receipt photo stays behind on a shared computer.
import { useSyncExternalStore } from 'react'
import type { LineDraft } from './receiptForm'
import { supabase } from './supabase'

export type ReceiptDraft = {
  photo: { file: Blob; url: string } | null // url: for the preview
  form: { storeId: string; date: string; lines: LineDraft[] }
  readResult: string | null // what the last OCR reading found
  sending: boolean
  sendError: string | null
  sentCount: number // > 0 after a receipt was sent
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
const listeners = new Set<() => void>() // the pages that show the draft now

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getDraft = () => draft

// Changes some parts of the draft; the others stay the same.
export function changeDraft(changes: Partial<ReceiptDraft>) {
  const old = draft
  draft = { ...old, ...changes }
  // The old preview is not needed any more: free its memory
  if (old.photo && old.photo !== draft.photo) URL.revokeObjectURL(old.photo.url)

  // Nothing is saved before "Send", so while there is work the browser asks
  // before a reload or closing the tab, whichever page of Fening is open.
  // Adding the same listener twice does nothing, so this is safe to repeat.
  const hasWork = draft.photo !== null || draft.form.lines.length > 0
  if (hasWork) window.addEventListener('beforeunload', askBeforeLeaving)
  else window.removeEventListener('beforeunload', askBeforeLeaving)

  listeners.forEach((listener) => listener())
}

function askBeforeLeaving(event: BeforeUnloadEvent) {
  event.preventDefault()
}

// "old" is always the newest form, also when the User typed during a reading
export function changeForm(change: (old: ReceiptDraft['form']) => ReceiptDraft['form']) {
  changeDraft({ form: change(draft.form) })
}

export function setDraftPhoto(file: Blob) {
  changeDraft({ photo: { file, url: URL.createObjectURL(file) } })
}

export function clearDraft() {
  changeDraft(EMPTY)
}

// The draft for a page: the page is drawn again after every change.
export function useReceiptDraft(): ReceiptDraft {
  return useSyncExternalStore(subscribe, getDraft)
}

// The draft belongs to one person. When they log out, or someone else logs
// in, it is cleared, so nobody sees another person's receipt.
let ownerId: string | null = null
supabase.auth.onAuthStateChange((_event, session) => {
  const userId = session?.user.id ?? null
  if (userId === ownerId) return
  ownerId = userId
  clearDraft()
})
