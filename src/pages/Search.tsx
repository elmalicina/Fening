// Search and category browsing, without prices. Works without logging in.
// What is being looked for is kept in the address (/search?q=meggle or
// /search?group=pica&sub=kafa), so the browser's Back button returns to the
// results. Categories have two levels: a main category (group) and its
// subcategory (sub). Old links like /search?category=kafa still work.
//
// "Add to list" puts the Product on the list the List page shows, and the
// page stays on search so more products can be added:
// - Guest: the temporary list in this tab;
// - logged-in User: their current named list (the one opened or chosen
//   last), or a new "Unnamed list 1" when they have none (ticket 11).
//   With two or more lists, a dropdown above the results changes it.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '../components/Button'
import NavIcon from '../components/NavIcon'
import ProductImage from '../components/ProductImage.tsx'
import { MAIN_CATEGORIES, findSubcategory, mainCategoryOf, subcategoryOfCategory } from '../lib/categories'
import { setCurrentListId } from '../lib/currentList'
import {
  addToCurrentList,
  loadListItems,
  loadLists,
  pickCurrentList,
  type NamedList,
} from '../lib/namedLists'
import {
  groupByComparisonGroup,
  productImage,
  productsInCategory,
  productsInSubcategory,
  searchProducts,
  type Product,
} from '../lib/products'
import { saveRecentSearch } from '../lib/recentSearch'
import { useGuestList } from '../lib/useGuestList'
import { useRole } from '../lib/useRole'
import { useSession } from '../lib/useSession'

// What search knows about a logged-in User's lists: all of them (for the
// dropdown), which one products go to, and how many of each Product that
// list has (to show "Add one more (2 in list)").
type MyLists = {
  userId: string
  lists: NamedList[] // newest first
  currentId: number | null // null = no lists yet
  quantities: Map<number, number>
}

function quantitiesOf(items: { productId: number; quantity: number }[]): Map<number, number> {
  return new Map(items.map((item) => [item.productId, item.quantity]))
}

// The look of a category chip; aria-pressed marks the chosen one
const chipClass =
  'min-h-10 border border-line bg-surface px-3 text-sm font-semibold transition-colors hover:border-navy aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-surface'

function Search() {
  const [params, setParams] = useSearchParams()
  const guestList = useGuestList()
  const session = useSession() // undefined = still checking, null = Guest
  const userId = session?.user.id
  const isAdmin = useRole() === 'admin' // ticket 16: Admins set prices directly

  const [loadedLists, setLoadedLists] = useState<MyLists | null>(null)
  const [addingId, setAddingId] = useState<number | null>(null) // the Product being saved
  const [addMessage, setAddMessage] = useState<{ text: string; failed: boolean } | null>(null)

  // A logged-in User: load their lists and the current list's items once.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    loadLists()
      .then(async (lists) => {
        const current = pickCurrentList(lists, userId)
        const items = current ? await loadListItems(current.id) : []
        if (!cancelled)
          setLoadedLists({ userId, lists, currentId: current?.id ?? null, quantities: quantitiesOf(items) })
      })
      .catch(() => {
        // Only the dropdown and the "(2 in list)" numbers are missing; adding still works.
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  // Only use what was loaded for the person logged in now.
  const myLists = loadedLists?.userId === userId ? loadedLists : null

  function quantityOnList(productId: number): number {
    if (userId) return myLists?.quantities.get(productId) ?? 0
    return guestList.items.find((item) => item.productId === productId)?.quantity ?? 0
  }

  // The User picked another list in the dropdown: remember it (the List
  // page and the next visit use it too) and load its quantities.
  async function handleChooseList(listId: number) {
    if (!userId || !myLists) return
    setCurrentListId(userId, listId)
    setAddMessage(null)
    // switch at once; the quantities follow when they arrive
    setLoadedLists({ ...myLists, currentId: listId, quantities: new Map() })
    try {
      const items = await loadListItems(listId)
      // only if the User has not picked yet another list meanwhile
      setLoadedLists((latest) =>
        latest && latest.currentId === listId ? { ...latest, quantities: quantitiesOf(items) } : latest,
      )
    } catch {
      // the numbers stay empty; adding still works
    }
  }

  async function handleAdd(product: Product, variant: string) {
    setAddMessage(null)
    if (!userId) {
      // Guest: a copy of what the list page shows; the group title is the variant
      guestList.add({
        productId: product.id,
        name: product.name,
        brand: product.brand,
        sizeLabel: product.size_label,
        variant,
      })
      return
    }

    setAddingId(product.id) // disables the button, so a double click adds only once
    try {
      const { list, items } = await addToCurrentList(userId, product.id)
      setLoadedLists((latest) => {
        const lists = latest?.userId === userId ? latest.lists : []
        return {
          userId,
          // a list made just now ("Unnamed list 1") joins the dropdown, as the newest
          lists: lists.some((known) => known.id === list.id) ? lists : [list, ...lists],
          currentId: list.id,
          quantities: quantitiesOf(items),
        }
      })
      setAddMessage({ text: `Added ${product.name} to “${list.name}”.`, failed: false })
    } catch {
      setAddMessage({ text: 'Couldn’t add the product. Try again.', failed: true })
    } finally {
      setAddingId(null)
    }
  }

  const q = params.get('q') ?? ''
  // An old link (?category=kafa) is the same as choosing that subcategory.
  // ?category=ostalo has no subcategory: it shows everything in "Ostalo".
  const oldCategory = params.get('category') ?? ''
  const chosenSub = findSubcategory(params.get('sub') ?? '') ?? subcategoryOfCategory(oldCategory)
  const main =
    (chosenSub && mainCategoryOf(chosenSub.id)) || MAIN_CATEGORIES.find((item) => item.id === params.get('group'))
  // a main category with one subcategory (Jaja) has nothing to choose
  const sub = chosenSub ?? (main?.subcategories.length === 1 ? main.subcategories[0] : undefined)
  const wholeCategory = sub ? '' : oldCategory

  // The answer remembers which request it belongs to (requestKey), so an old
  // answer is never shown for a new search.
  const requestKey = q ? `q:${q}` : sub ? `sub:${sub.id}` : wholeCategory ? `category:${wholeCategory}` : ''
  const [result, setResult] = useState<{
    requestKey: string
    products: Product[]
    failed: boolean
  } | null>(null)

  useEffect(() => {
    if (!requestKey) return
    let cancelled = false // ignore the answer if the search changed meanwhile

    const request = q
      ? searchProducts(q)
      : sub
        ? productsInSubcategory(sub)
        : productsInCategory(wholeCategory)
    request.then(
      (products) => {
        if (!cancelled) setResult({ requestKey, products, failed: false })
      },
      () => {
        if (!cancelled) setResult({ requestKey, products: [], failed: true })
      },
    )

    return () => {
      cancelled = true
    }
  }, [requestKey, q, sub, wholeCategory])

  // A logged-in User: remember this search for the home page ("Your latest search")
  useEffect(() => {
    if (!userId || !requestKey) return
    // "Your latest search" on the home page knows real categories only, so a
    // type inside "Ostalo" is remembered as "Ostalo"
    const categoryId = sub ? sub.category : wholeCategory
    saveRecentSearch(userId, q ? { kind: 'text', value: q } : { kind: 'category', value: categoryId })
  }, [userId, requestKey, q, sub, wholeCategory])

  const current = result?.requestKey === requestKey ? result : null

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('q')).trim()
    setParams(text ? { q: text } : {})
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="text-2xl sm:text-3xl">Search products</h1>

      {/* Logged-in Users with two or more lists choose where products go,
          before they search. (One list or none: nothing to choose. Guests:
          one temporary list.) A navy bar, like the "How it works" panel on
          the home page, so it stands out from the white search parts. */}
      {myLists && myLists.lists.length > 1 && myLists.currentId !== null && (
        <div className="flex items-center gap-3 bg-navy py-2 pr-3 pl-4 text-white dark:border dark:border-line dark:bg-blue-wash">
          <span className="shrink-0 text-blue-light">
            <NavIcon name="list" />
          </span>
          <label className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs font-medium tracking-wide text-navy-soft uppercase">Adding products to</span>
            {/* relative: the ▾ arrow below is placed on top of the select */}
            <span className="relative">
              <select
                value={myLists.currentId}
                onChange={(event) => handleChooseList(Number(event.target.value))}
                disabled={addingId !== null} // not while a product is being saved
                // appearance-none hides the browser's own arrow, so ours fits the navy bar
                className="min-h-10 w-full cursor-pointer appearance-none truncate bg-transparent pr-24 font-heading text-lg font-semibold text-white disabled:cursor-wait disabled:opacity-60"
              >
                {myLists.lists.map((list) => (
                  // the open list of options has a white background, so dark text
                  <option key={list.id} value={list.id} className="bg-surface text-navy">
                    {list.name}
                  </option>
                ))}
              </select>
              {/* "Change ▾" shows the bar can be clicked; clicks go through to the select */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-1 text-sm font-semibold text-blue-light"
              >
                Change <span className="text-xl leading-none">▾</span>
              </span>
            </span>
          </label>
        </div>
      )}

      <form onSubmit={handleSubmit} role="search" className="flex gap-2">
        {/* key={q}: refill the box when the address changes (Back button) */}
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          aria-label="Search by product or brand"
          placeholder="Product or brand"
          className="min-h-12 min-w-0 flex-1 rounded-card border-2 border-navy bg-surface px-4 placeholder:text-muted"
        />
        <Button type="submit" className="rounded-card">
          Search
        </Button>
      </form>

      {/* Two levels: the main categories, and under the chosen one its
          subcategories. The chosen chip of each level is highlighted. */}
      <nav aria-label="Categories" className="flex flex-col gap-3">
        <ul className="flex flex-wrap gap-2">
          {MAIN_CATEGORIES.map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                // clicking the chosen main category again goes back to all of them
                onClick={() => setParams(id === main?.id ? {} : { group: id })}
                aria-pressed={id === main?.id}
                className={chipClass}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
        {main && (
          <div className="flex flex-col gap-2 border-l-2 border-navy pl-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button
                type="button"
                onClick={() => setParams({})}
                className="min-h-10 text-sm font-semibold text-blue hover:underline"
              >
                ‹ All categories
              </button>
              <span className="font-heading font-semibold">{main.name}</span>
            </div>
            <ul className={`flex flex-wrap gap-2 ${main.subcategories.length > 1 ? '' : 'hidden'}`}>
              {main.subcategories.map(({ id, name }) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setParams({ group: main.id, sub: id })}
                    aria-pressed={id === sub?.id}
                    className={chipClass}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>

      {/* after an add by a logged-in User: which list it went to */}
      {addMessage && (
        <p role={addMessage.failed ? 'alert' : 'status'} className={addMessage.failed ? 'text-danger' : 'text-muted'}>
          {addMessage.text}
        </p>
      )}

      {!requestKey ? (
        <p className="text-muted">
          {main ? 'Pick a subcategory to see its products.' : 'Search for a product or brand, or pick a category.'}
        </p>
      ) : !current ? (
        <p role="status" className="text-muted">
          Loading…
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          Couldn’t load products. Try again later.
        </p>
      ) : current.products.length === 0 ? (
        <p role="status" className="text-muted">
          No products found.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {groupByComparisonGroup(current.products).map((group) => (
            // <details> opens and closes on click by itself, closed at first.
            // requestKey in the key: a new search starts with closed groups.
            <details
              key={`${requestKey}:${group.key}`}
              className="group animate-rise border border-line bg-surface open:border-navy"
            >
              <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-4 py-3">
                <span>
                  <span className="block font-heading font-semibold">{group.title}</span>
                  <span className="block text-sm text-muted">
                    {group.products.length === 1 ? '1 product' : `${group.products.length} products`}
                  </span>
                </span>
                {/* the arrow turns when the group is open */}
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              {/* small photo cards: 2 per row on phones, up to 5 on desktop, so about
                  three rows fit on one screen */}
              <ul className="grid animate-fade grid-cols-2 gap-3 border-t border-line p-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {group.products.map((product) => {
                  const quantity = quantityOnList(product.id)
                  return (
                    <li
                      key={product.id}
                      className="flex flex-col overflow-hidden rounded-card border border-line bg-surface transition hover:-translate-y-1 hover:border-blue"
                    >
                      <ProductImage url={productImage(product)} size="lg" />
                      <div className="flex flex-1 flex-col gap-1 p-3">
                        {/* line-clamp-2: long names stop after two lines with "…" (title shows all) */}
                        <p title={product.name} className="line-clamp-2 text-sm font-semibold break-words">
                          {product.name}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {[product.brand, product.size_label].filter(Boolean).join(' · ')}
                        </p>
                        {/* mt-auto pushes the buttons to the bottom, so they line up across a row */}
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={() => handleAdd(product, group.title)}
                          // still checking who is logged in, or this Product is being saved
                          disabled={session === undefined || addingId === product.id}
                          className="mt-auto w-full px-2 text-sm"
                        >
                          {addingId === product.id
                            ? 'Adding…'
                            : quantity > 0
                              ? `Add one more (${quantity} in list)`
                              : 'Add to list'}
                        </Button>
                        {/* "Compare this product": the comparison page for just this one */}
                        <Link
                          to={`/compare?product=${product.id}`}
                          className="text-center text-xs font-semibold text-blue hover:underline"
                        >
                          Compare prices
                        </Link>
                        {/* ticket 16: Admins set a price directly, without the queue */}
                        {isAdmin ? (
                          <Link
                            to={`/admin/price?product=${product.id}`}
                            className="text-center text-xs font-semibold text-blue hover:underline"
                          >
                            Set price
                          </Link>
                        ) : (
                          /* ticket 14: logged-in Users can report a price they saw */
                          session && (
                            <Link
                              to={`/submit?product=${product.id}`}
                              className="text-center text-xs font-semibold text-blue hover:underline"
                            >
                              Submit a price
                            </Link>
                          )
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </details>
          ))}
        </div>
      )}

      {/* ticket 15: logged-in Users can report a Product that is missing.
          Shown after every finished search, with or without results. */}
      {session && current && !current.failed && (
        <p className="text-sm text-muted">
          Can’t find the product?{' '}
          <Link to="/submit/new" className="font-semibold text-blue hover:underline">
            Submit a new product
          </Link>
        </p>
      )}
    </div>
  )
}

export default Search
