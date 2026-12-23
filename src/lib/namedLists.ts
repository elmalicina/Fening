// Named shopping lists for logged-in Users (ticket 11), saved in Supabase.
// RLS in the database makes sure each User only ever sees and changes their
// own lists, so these functions do not need to check who is logged in.
// Like the Guest list, an item is an exact Product with a quantity, no prices.
import { getCurrentListId, setCurrentListId } from './currentList'
import { MAX_QUANTITY } from './guestList'
import { nextUnnamedName } from './listNames'
import { groupTitle } from './products'
import type { Language } from './translate.ts'
import { supabase } from './supabase'

export type NamedList = {
  id: number
  name: string
  createdAt: string
  itemCount: number
}

// The same shape as a Guest list item, so screens and Compare can treat both
// kinds of list alike.
export type NamedListItem = {
  productId: number
  name: string
  brand: string | null
  sizeLabel: string | null
  variant: string // the comparison group, e.g. "Mlijeko 2.8% · trajno (UHT)"
  quantity: number
}

// What Supabase sends back. "shopping_list_items(count)" asks for the number
// of items instead of the items themselves.
type ListRow = {
  id: number
  name: string
  created_at: string
  shopping_list_items: { count: number }[]
}

type ItemRow = {
  product_id: number
  quantity: number
  products: { name: string; brand: string | null; size_label: string | null; variant_key: string }
}

const LIST_COLUMNS = 'id, name, created_at, shopping_list_items(count)'

function toNamedList(row: ListRow): NamedList {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    itemCount: row.shopping_list_items[0]?.count ?? 0,
  }
}

// ---- Lists ----

// All lists of the logged-in User, newest first.
export async function loadLists(): Promise<NamedList[]> {
  const { data, error } = await supabase
    .from('shopping_lists')
    .select(LIST_COLUMNS)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false }) // two lists made in the same instant: the later one first
  if (error) throw new Error(error.message)
  return (data as ListRow[]).map(toNamedList)
}

// null = no such list, or it belongs to someone else (RLS hides it).
export async function getList(id: number): Promise<NamedList | null> {
  const { data, error } = await supabase.from('shopping_lists').select(LIST_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toNamedList(data as ListRow) : null
}

// The name should be checked with validateListName first. The owner
// (user_id) is filled in by the database from the login.
export async function createList(name: string): Promise<NamedList> {
  const { data, error } = await supabase
    .from('shopping_lists')
    .insert({ name: name.trim() })
    .select(LIST_COLUMNS)
    .single()
  if (error) throw new Error(error.message)
  return toNamedList(data as ListRow)
}

export async function renameList(id: number, name: string): Promise<void> {
  const { error } = await supabase.from('shopping_lists').update({ name: name.trim() }).eq('id', id)
  if (error) throw new Error(error.message)
}

// Saves a whole list at once, with the same Products, quantities and order
// (ticket 12). If the items cannot be saved, the new list is deleted again, so
// no half-empty list is left behind.
export async function createListWithItems(
  name: string,
  items: { productId: number; quantity: number }[],
): Promise<NamedList> {
  const list = await createList(name)
  const now = Date.now()
  const { error } = await supabase.from('shopping_list_items').insert(
    items.map((item, index) => ({
      list_id: list.id,
      product_id: item.productId,
      quantity: item.quantity,
      added_at: new Date(now + index).toISOString(), // keeps the order
    })),
  )
  if (error) {
    await deleteList(list.id)
    throw new Error(error.message)
  }
  return { ...list, itemCount: items.length }
}

// Its items are deleted with it (on delete cascade in the database).
export async function deleteList(id: number): Promise<void> {
  const { error } = await supabase.from('shopping_lists').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ---- Items ----

// The items of one list, in the order they were added. Name, brand and size
// come from the Product itself, so they are never out of date.
export async function loadListItems(listId: number, language: Language = 'bs'): Promise<NamedListItem[]> {
  const { data, error } = await supabase
    .from('shopping_list_items')
    .select('product_id, quantity, products(name, brand, size_label, variant_key)')
    .eq('list_id', listId)
    .order('added_at')
    .order('product_id')
  if (error) throw new Error(error.message)
  return (data as unknown as ItemRow[]).map((row) => ({
    productId: row.product_id,
    name: row.products.name,
    brand: row.products.brand,
    sizeLabel: row.products.size_label,
    variant: groupTitle(row.products.variant_key, language),
    quantity: row.quantity,
  }))
}

// Adds the Product with quantity 1, or adds 1 if it is already on the list
// (the same rule as the Guest list).
export async function addProductToList(listId: number, productId: number): Promise<void> {
  const { data: existing, error } = await supabase
    .from('shopping_list_items')
    .select('quantity')
    .eq('list_id', listId)
    .eq('product_id', productId)
    .maybeSingle()
  if (error) throw new Error(error.message)

  if (existing) {
    await setItemQuantity(listId, productId, existing.quantity + 1)
    return
  }
  const insert = await supabase.from('shopping_list_items').insert({ list_id: listId, product_id: productId })
  if (insert.error) throw new Error(insert.error.message)
}

// Sets a new quantity, kept between 1 and MAX_QUANTITY (the database allows
// the same range). To go below 1, use removeItemFromList.
export async function setItemQuantity(listId: number, productId: number, quantity: number): Promise<void> {
  const safe = Math.min(Math.max(Math.round(quantity), 1), MAX_QUANTITY)
  const { error } = await supabase
    .from('shopping_list_items')
    .update({ quantity: safe })
    .eq('list_id', listId)
    .eq('product_id', productId)
  if (error) throw new Error(error.message)
}

export async function removeItemFromList(listId: number, productId: number): Promise<void> {
  const { error } = await supabase
    .from('shopping_list_items')
    .delete()
    .eq('list_id', listId)
    .eq('product_id', productId)
  if (error) throw new Error(error.message)
}

// ---- The list search adds to ----

// The list the User opened or chose last; if that one is gone (deleted, or
// never chosen), the newest list. null = the User has no lists yet.
// `lists` must be newest first, as loadLists gives them.
export function pickCurrentList(lists: NamedList[], userId: string): NamedList | null {
  const remembered = getCurrentListId(userId)
  return lists.find((list) => list.id === remembered) ?? lists[0] ?? null
}

export async function findCurrentList(userId: string): Promise<NamedList | null> {
  return pickCurrentList(await loadLists(), userId)
}

// "Add to list" in search for a logged-in User: adds the Product to the
// current list. A User with no lists gets "Lista bez imena 1" made for them,
// so they never have to create or name a list first.
// Returns the list and its items, so search can show the new quantity.
export async function addToCurrentList(
  userId: string,
  productId: number,
): Promise<{ list: NamedList; items: NamedListItem[] }> {
  // no lists at all, so the first free name is "Lista bez imena 1"
  const list = (await findCurrentList(userId)) ?? (await createList(nextUnnamedName([])))
  setCurrentListId(userId, list.id)
  await addProductToList(list.id, productId)
  return { list, items: await loadListItems(list.id) }
}
