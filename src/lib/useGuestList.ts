import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  CHANGED_EVENT,
  addProduct,
  loadGuestList,
  removeItem,
  saveGuestList,
  setQuantity,
  type NewGuestListItem,
} from './guestList'

// The Guest list for a page: what is on it, and ways to change it.
// Every change is saved in the tab (sessionStorage), so it survives a page
// refresh but not closing the tab. Each tab has its own list, so there is
// nothing to keep in step between tabs. Parts of the same page that use the
// list are kept in step by the "changed" message.
export function useGuestList() {
  // loadGuestList is passed without () so it runs only once, on the first render
  const [items, setItems] = useState(loadGuestList)

  // Save after every change
  useEffect(() => saveGuestList(items), [items])

  // Another part of the page changed the list: read it again
  useEffect(() => {
    const reload = () => setItems(loadGuestList())
    window.addEventListener(CHANGED_EVENT, reload)
    return () => window.removeEventListener(CHANGED_EVENT, reload)
  }, [])

  return {
    items,
    add: (product: NewGuestListItem) => setItems((current) => addProduct(current, product)),
    changeQuantity: (productId: number, quantity: number) =>
      setItems((current) => setQuantity(current, productId, quantity)),
    remove: (productId: number) => setItems((current) => removeItem(current, productId)),
    clear: () => setItems([]),
  }
}

// ---- "Not now" on the offer to save the list (ticket 12) ----

const POSTPONED_KEY = 'fening.guestList.offerPostponed'
const POSTPONED_EVENT = 'fening:offer-postponed-changed'

function setPostponed(postponed: boolean) {
  if (postponed) sessionStorage.setItem(POSTPONED_KEY, 'yes')
  else sessionStorage.removeItem(POSTPONED_KEY)
  window.dispatchEvent(new Event(POSTPONED_EVENT))
}

export const postponeOffer = () => setPostponed(true)
export const showOfferAgain = () => setPostponed(false)
export const forgetPostponedOffer = () => setPostponed(false)

function subscribeToPostponed(onChange: () => void) {
  window.addEventListener(POSTPONED_EVENT, onChange)
  return () => window.removeEventListener(POSTPONED_EVENT, onChange)
}

// true after "Not now". useSyncExternalStore is React's hook for reading a
// value kept outside React, here in sessionStorage.
export function useOfferPostponed() {
  return useSyncExternalStore(subscribeToPostponed, () => sessionStorage.getItem(POSTPONED_KEY) === 'yes')
}
