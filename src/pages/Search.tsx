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
//   last), or a new "Lista bez imena 1" when they have none (ticket 11).
//   With two or more lists, a dropdown above the results changes it.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '../components/Button'
import Mascot from '../components/Mascot'
import NavIcon from '../components/NavIcon'
import TextField from '../components/TextField'
import ProductImage from '../components/ProductImage.tsx'
import { MAIN_CATEGORIES, findSubcategory, localName, mainCategoryOf, subcategoryOfCategory } from '../lib/categories'
import { useT } from '../lib/language'
import { setCurrentListId } from '../lib/currentList'
import {
  addToCurrentList,
  createList,
  loadListItems,
  loadLists,
  pickCurrentList,
  type NamedList,
} from '../lib/namedLists'
import { sortProductsByStores } from '../lib/productOrder'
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
import { validateListName } from '../lib/validation'
import { showListName } from '../lib/listNames'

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
  'min-h-10 rounded-full border border-line bg-surface px-4 text-sm font-semibold transition hover:-translate-y-0.5 hover:border-navy active:scale-95 aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-surface'

function Search() {
  const [params, setParams] = useSearchParams()
  const guestList = useGuestList()
  const session = useSession() // undefined = still checking, null = Guest
  const { language, t, tCount } = useT() // texts and category names follow the app's language
  const userId = session?.user.id
  const isAdmin = useRole() === 'admin' // ticket 16: Admins set prices directly

  const [loadedLists, setLoadedLists] = useState<MyLists | null>(null)
  // The "New list" box above the results (a logged-in User makes and names a list here)
  const [newListOpen, setNewListOpen] = useState(false)
  const [newListName, setNewListName] = useState('')
  const [newListError, setNewListError] = useState<string | null>(null)
  const [creatingList, setCreatingList] = useState(false)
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

  // Makes a list with the typed name and sends the next products to it.
  async function handleCreateList(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId || creatingList) return
    const problem = validateListName(newListName, language)
    if (problem) {
      setNewListError(problem)
      return
    }
    setCreatingList(true)
    setNewListError(null)
    try {
      const list = await createList(newListName)
      setCurrentListId(userId, list.id) // the List page and the next visit use it too
      setLoadedLists((latest) => ({
        userId,
        lists: [list, ...(latest?.userId === userId ? latest.lists : [])], // newest first
        currentId: list.id,
        quantities: new Map(), // a new list is empty
      }))
      setNewListOpen(false)
      setNewListName('')
      setAddMessage({ text: t('search.created', { name: showListName(list.name, language) }), failed: false })
    } catch {
      setNewListError(t('myLists.createFailed'))
    } finally {
      setCreatingList(false)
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
          // a list made just now ("Lista bez imena 1") joins the dropdown, as the newest
          lists: lists.some((known) => known.id === list.id) ? lists : [list, ...lists],
          currentId: list.id,
          quantities: quantitiesOf(items),
        }
      })
      setAddMessage({ text: t('search.added', { product: product.name, list: showListName(list.name, language) }), failed: false })
    } catch {
      setAddMessage({ text: t('search.addFailed'), failed: true })
    } finally {
      setAddingId(null)
    }
  }

  // One product card: picture, name, and the buttons. `variant` is the group title (kept on a Guest list).
  function renderProduct(product: Product, variant: string) {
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
            onClick={() => handleAdd(product, variant)}
            // still checking who is logged in, or this Product is being saved
            disabled={session === undefined || addingId === product.id}
            className="mt-auto w-full px-2 text-sm"
          >
            {addingId === product.id
              ? t('search.adding')
              : quantity > 0
                ? t('search.addMore', { count: quantity })
                : t('search.add')}
          </Button>
          {/* "Compare this product": the comparison page for just this one */}
          <Link
            to={`/compare?product=${product.id}`}
            className="text-center text-xs font-semibold text-blue hover:underline"
          >
            {t('search.compare')}
          </Link>
          {/* ticket 16: Admins set a price directly, without the queue */}
          {isAdmin ? (
            <Link
              to={`/admin/price?product=${product.id}`}
              className="text-center text-xs font-semibold text-blue hover:underline"
            >
              {t('compare.setPrice')}
            </Link>
          ) : (
            /* ticket 14: logged-in Users can report a price they saw */
            session && (
              <Link
                to={`/submit?product=${product.id}`}
                className="text-center text-xs font-semibold text-blue hover:underline"
              >
                {t('search.submitPrice')}
              </Link>
            )
          )}
        </div>
      </li>
    )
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
  // The label on a card in a flat list: the name of the comparison group the Product is in
  const titleOf = new Map<number, string>(
    current && sub?.flatList
      ? groupByComparisonGroup(current.products, language).flatMap((group) => group.products.map((product) => [product.id, group.title] as const))
      : [],
  )

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('q')).trim()
    setParams(text ? { q: text } : {})
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="text-2xl sm:text-3xl">{t('search.title')}</h1>

      {/* barcode and scan: logged-in Users can scan the package instead of typing the name */}
      {session && (
        <p className="-mt-3 text-sm text-muted">
          {t('search.inHand')}{' '}
          <Link to="/scan" className="font-semibold text-blue hover:underline">
            {t('search.scan')}
          </Link>
        </p>
      )}

      {/* Logged-in Users choose where products go, or make a new list, before
          they search. (No list yet: the first "Add to list" makes one. Guests:
          one temporary list.) A navy bar, like the "How it works" panel on
          the home page, so it stands out from the white search parts. */}
      {myLists && myLists.currentId !== null && (
        <div className="flex items-center gap-3 bg-navy p-4 text-white dark:border dark:border-line dark:bg-blue-wash">
          <span className="shrink-0 text-blue-light">
            <NavIcon name="list" />
          </span>
          <label className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs font-medium tracking-wide text-navy-soft uppercase">{t('search.addingTo')}</span>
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
                    {showListName(list.name, language)}
                  </option>
                ))}
              </select>
              {/* "Change ▾" shows the bar can be clicked; clicks go through to the select */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-1 text-sm font-semibold text-blue-light"
              >
                {t('search.change')} <span className="text-xl leading-none">▾</span>
              </span>
            </span>
          </label>
          <button
            type="button"
            onClick={() => setNewListOpen((open) => !open)}
            aria-expanded={newListOpen}
            disabled={addingId !== null}
            // self-end: level with the list name and "Change" (the small caption above them is skipped)
            className="flex min-h-10 shrink-0 items-center self-end px-2 text-sm font-semibold text-blue-light underline underline-offset-2 hover:text-white disabled:opacity-60"
          >
            {t('search.newList')}
          </button>
        </div>
      )}

      {myLists && newListOpen && (
        <form onSubmit={handleCreateList} className="flex flex-col gap-3 border border-line bg-surface p-5">
          <TextField
            label={t('search.newListName')}
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            disabled={creatingList}
            errors={newListError ? [newListError] : []}
            autoFocus
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={creatingList}>
              {creatingList ? t('signup.creating') : t('search.createList')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={creatingList}
              onClick={() => {
                setNewListOpen(false)
                setNewListError(null)
              }}
            >
              {t('common.cancel')}
            </Button>
          </div>
        </form>
      )}

      <form onSubmit={handleSubmit} role="search" className="flex gap-2">
        {/* key={q}: refill the box when the address changes (Back button) */}
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          aria-label={t('search.label')}
          placeholder={t('search.placeholder')}
          className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-navy bg-surface px-4 placeholder:text-muted"
        />
        <Button type="submit">
          {t('search.submit')}
        </Button>
      </form>

      {/* Two levels: the main categories, and under the chosen one its
          subcategories. The chosen chip of each level is highlighted. */}
      <nav aria-label={t('search.categories')} className="flex flex-col gap-3">
        <ul className="flex flex-wrap gap-2">
          {MAIN_CATEGORIES.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                // clicking the chosen main category again goes back to all of them
                onClick={() => setParams(item.id === main?.id ? {} : { group: item.id })}
                aria-pressed={item.id === main?.id}
                className={chipClass}
              >
                {localName(item, language)}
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
                {t('search.allCategories')}
              </button>
              <span className="font-heading font-semibold">{localName(main, language)}</span>
            </div>
            <ul className={`flex flex-wrap gap-2 ${main.subcategories.length > 1 ? '' : 'hidden'}`}>
              {main.subcategories.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setParams({ group: main.id, sub: item.id })}
                    aria-pressed={item.id === sub?.id}
                    className={chipClass}
                  >
                    {localName(item, language)}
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
        <div className="flex items-center gap-4">
          <Mascot pose="detective" className="h-32" />
          <p className="text-muted">{main ? t('search.pickSub') : t('search.start')}</p>
        </div>
      ) : !current ? (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      ) : current.failed ? (
        <p role="alert" className="text-danger">
          {t('search.loadFailed')}
        </p>
      ) : current.products.length === 0 ? (
        <div className="flex items-center gap-4">
          <Mascot pose="thinking" className="h-32" />
          <p role="status" className="text-muted">
            {t('search.none')}
          </p>
        </div>
      ) : q ? (
        // A name search shows the products at once, without the group rows
        <ul className="grid animate-fade grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {groupByComparisonGroup(current.products, language).flatMap((group) =>
            group.products.map((product) => renderProduct(product, group.title)),
          )}
        </ul>
      ) : sub?.flatList ? (
        // No comparison groups: all the Products of the subcategory at once, the ones sold by more
        // Stores first. The small label on a card is still the name of its comparison group.
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">{tCount('home.productCount', current.products.length)}</p>
          <ul className="grid animate-fade grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {sortProductsByStores(current.products).map((product) => renderProduct(product, titleOf.get(product.id) ?? ''))}
          </ul>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {groupByComparisonGroup(current.products, language).map((group) => (
            // <details> opens and closes on click by itself, closed at first.
            // requestKey in the key: a new search starts with closed groups.
            <details
              key={`${requestKey}:${group.key}`}
              className="group animate-rise border border-line bg-surface open:border-navy"
            >
              <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 p-5">
                <span>
                  <span className="block font-heading font-semibold">{group.title}</span>
                  <span className="block text-sm text-muted">
                    {tCount('home.productCount', group.products.length)}
                  </span>
                </span>
                {/* the arrow turns when the group is open */}
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              {/* small photo cards: 2 per row on phones, up to 5 on desktop, so about
                  three rows fit on one screen */}
              <ul className="grid animate-fade grid-cols-2 gap-3 border-t border-line p-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {group.products.map((product) => renderProduct(product, group.title))}
              </ul>
            </details>
          ))}
        </div>
      )}

      {/* ticket 15: logged-in Users can report a Product that is missing.
          Always shown at the bottom of the page, also before a search. */}
      {session && (
        <p className="text-sm text-muted">
          {t('search.cantFind')}{' '}
          <Link to="/submit/new" className="font-semibold text-blue hover:underline">
            {t('mySubmissions.newProduct')}
          </Link>
        </p>
      )}
    </div>
  )
}

export default Search
