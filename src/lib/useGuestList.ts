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

export function useGuestList() {
  const [items, setItems] = useState(loadGuestList)

  useEffect(() => saveGuestList(items), [items])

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

export function useOfferPostponed() {
  return useSyncExternalStore(subscribeToPostponed, () => sessionStorage.getItem(POSTPONED_KEY) === 'yes')
}
