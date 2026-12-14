import { useEffect, useState } from 'react'
import {
  addProduct,
  loadGuestList,
  removeItem,
  saveGuestList,
  setQuantity,
  STORAGE_KEY,
  type NewGuestListItem,
} from './guestList'

// The Guest list for a page: what is on it, and ways to change it.
// Every change is saved in the browser, so it survives a page refresh.
export function useGuestList() {
  // loadGuestList is passed without () so it runs only once, on the first render
  const [items, setItems] = useState(loadGuestList)

  // Save after every change
  useEffect(() => saveGuestList(items), [items])

  // When the list is changed in another tab, the browser tells this tab with a
  // "storage" event. Reloading the list then stops this tab from saving its
  // old copy over the other tab's changes.
  // (key is null when all of localStorage was cleared.)
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) setItems(loadGuestList())
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage) // stop listening on leave
  }, [])

  return {
    items,
    add: (product: NewGuestListItem) => setItems((current) => addProduct(current, product)),
    changeQuantity: (productId: number, quantity: number) =>
      setItems((current) => setQuantity(current, productId, quantity)),
    remove: (productId: number) => setItems((current) => removeItem(current, productId)),
  }
}
