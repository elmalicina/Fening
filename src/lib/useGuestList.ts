import { useEffect, useState } from 'react'
import {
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
// nothing to keep in step between tabs.
export function useGuestList() {
  // loadGuestList is passed without () so it runs only once, on the first render
  const [items, setItems] = useState(loadGuestList)

  // Save after every change
  useEffect(() => saveGuestList(items), [items])

  return {
    items,
    add: (product: NewGuestListItem) => setItems((current) => addProduct(current, product)),
    changeQuantity: (productId: number, quantity: number) =>
      setItems((current) => setQuantity(current, productId, quantity)),
    remove: (productId: number) => setItems((current) => removeItem(current, productId)),
  }
}
