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

export type NamedListItem = {
  productId: number
  name: string
  brand: string | null
  sizeLabel: string | null
  variant: string
  quantity: number
}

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

export async function loadLists(): Promise<NamedList[]> {
  const { data, error } = await supabase
    .from('shopping_lists')
    .select(LIST_COLUMNS)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
  if (error) throw new Error(error.message)
  return (data as ListRow[]).map(toNamedList)
}

export async function getList(id: number): Promise<NamedList | null> {
  const { data, error } = await supabase.from('shopping_lists').select(LIST_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toNamedList(data as ListRow) : null
}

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
      added_at: new Date(now + index).toISOString(),
    })),
  )
  if (error) {
    await deleteList(list.id)
    throw new Error(error.message)
  }
  return { ...list, itemCount: items.length }
}

export async function deleteList(id: number): Promise<void> {
  const { error } = await supabase.from('shopping_lists').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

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

export function pickCurrentList(lists: NamedList[], userId: string): NamedList | null {
  const remembered = getCurrentListId(userId)
  return lists.find((list) => list.id === remembered) ?? lists[0] ?? null
}

export async function findCurrentList(userId: string): Promise<NamedList | null> {
  return pickCurrentList(await loadLists(), userId)
}

export async function addToCurrentList(
  userId: string,
  productId: number,
): Promise<{ list: NamedList; items: NamedListItem[] }> {
  const list = (await findCurrentList(userId)) ?? (await createList(nextUnnamedName([])))
  setCurrentListId(userId, list.id)
  await addProductToList(list.id, productId)
  return { list, items: await loadListItems(list.id) }
}
