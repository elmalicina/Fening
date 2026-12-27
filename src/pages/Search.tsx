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

type MyLists = {
  userId: string
  lists: NamedList[]
  currentId: number | null
  quantities: Map<number, number>
}

function quantitiesOf(items: { productId: number; quantity: number }[]): Map<number, number> {
  return new Map(items.map((item) => [item.productId, item.quantity]))
}

const chipClass =
  'min-h-10 rounded-full border border-line bg-surface px-4 text-sm font-semibold transition hover:-translate-y-0.5 hover:border-navy active:scale-95 aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-surface'

function Search() {
  const [params, setParams] = useSearchParams()
  const guestList = useGuestList()
  const session = useSession()
  const { language, t, tCount } = useT()
  const userId = session?.user.id
  const isAdmin = useRole() === 'admin'

  const [loadedLists, setLoadedLists] = useState<MyLists | null>(null)
  const [newListOpen, setNewListOpen] = useState(false)
  const [newListName, setNewListName] = useState('')
  const [newListError, setNewListError] = useState<string | null>(null)
  const [creatingList, setCreatingList] = useState(false)
  const [addingId, setAddingId] = useState<number | null>(null)
  const [addMessage, setAddMessage] = useState<{ text: string; failed: boolean } | null>(null)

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
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const myLists = loadedLists?.userId === userId ? loadedLists : null

  function quantityOnList(productId: number): number {
    if (userId) return myLists?.quantities.get(productId) ?? 0
    return guestList.items.find((item) => item.productId === productId)?.quantity ?? 0
  }

  async function handleChooseList(listId: number) {
    if (!userId || !myLists) return
    setCurrentListId(userId, listId)
    setAddMessage(null)
    setLoadedLists({ ...myLists, currentId: listId, quantities: new Map() })
    try {
      const items = await loadListItems(listId)
      setLoadedLists((latest) =>
        latest && latest.currentId === listId ? { ...latest, quantities: quantitiesOf(items) } : latest,
      )
    } catch {}
  }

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
      setCurrentListId(userId, list.id)
      setLoadedLists((latest) => ({
        userId,
        lists: [list, ...(latest?.userId === userId ? latest.lists : [])],
        currentId: list.id,
        quantities: new Map(),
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
      guestList.add({
        productId: product.id,
        name: product.name,
        brand: product.brand,
        sizeLabel: product.size_label,
        variant,
      })
      return
    }

    setAddingId(product.id)
    try {
      const { list, items } = await addToCurrentList(userId, product.id)
      setLoadedLists((latest) => {
        const lists = latest?.userId === userId ? latest.lists : []
        return {
          userId,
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

  function renderProduct(product: Product, variant: string) {
    const quantity = quantityOnList(product.id)
    return (
      <li
        key={product.id}
        className="flex flex-col overflow-hidden rounded-card border border-line bg-surface transition hover:-translate-y-1 hover:border-blue"
      >
        <ProductImage url={productImage(product)} size="lg" />
        <div className="flex flex-1 flex-col gap-1 p-3">
          <p title={product.name} className="line-clamp-2 text-sm font-semibold break-words">
            {product.name}
          </p>
          <p className="truncate text-xs text-muted">
            {[product.brand, product.size_label].filter(Boolean).join(' · ')}
          </p>
          <Button
            variant="secondary"
            type="button"
            onClick={() => handleAdd(product, variant)}
            disabled={session === undefined || addingId === product.id}
            className="mt-auto w-full px-2 text-sm"
          >
            {addingId === product.id
              ? t('search.adding')
              : quantity > 0
                ? t('search.addMore', { count: quantity })
                : t('search.add')}
          </Button>
          <Link
            to={`/compare?product=${product.id}`}
            className="text-center text-xs font-semibold text-blue hover:underline"
          >
            {t('search.compare')}
          </Link>
          {isAdmin ? (
            <Link
              to={`/admin/price?product=${product.id}`}
              className="text-center text-xs font-semibold text-blue hover:underline"
            >
              {t('compare.setPrice')}
            </Link>
          ) : (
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
  const oldCategory = params.get('category') ?? ''
  const chosenSub = findSubcategory(params.get('sub') ?? '') ?? subcategoryOfCategory(oldCategory)
  const main =
    (chosenSub && mainCategoryOf(chosenSub.id)) || MAIN_CATEGORIES.find((item) => item.id === params.get('group'))
  const sub = chosenSub ?? (main?.subcategories.length === 1 ? main.subcategories[0] : undefined)
  const wholeCategory = sub ? '' : oldCategory

  const requestKey = q ? `q:${q}` : sub ? `sub:${sub.id}` : wholeCategory ? `category:${wholeCategory}` : ''
  const [result, setResult] = useState<{
    requestKey: string
    products: Product[]
    failed: boolean
  } | null>(null)

  useEffect(() => {
    if (!requestKey) return
    let cancelled = false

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

  useEffect(() => {
    if (!userId || !requestKey) return
    const categoryId = sub ? sub.category : wholeCategory
    saveRecentSearch(userId, q ? { kind: 'text', value: q } : { kind: 'category', value: categoryId })
  }, [userId, requestKey, q, sub, wholeCategory])

  const current = result?.requestKey === requestKey ? result : null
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

      {session && (
        <p className="-mt-3 text-sm text-muted">
          {t('search.inHand')}{' '}
          <Link to="/scan" className="font-semibold text-blue hover:underline">
            {t('search.scan')}
          </Link>
        </p>
      )}

      {myLists && myLists.currentId !== null && (
        <div className="flex items-center gap-3 bg-navy p-4 text-white dark:border dark:border-line dark:bg-blue-wash">
          <span className="shrink-0 text-blue-light">
            <NavIcon name="list" />
          </span>
          <label className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs font-medium tracking-wide text-navy-soft uppercase">{t('search.addingTo')}</span>
            <span className="relative">
              <select
                value={myLists.currentId}
                onChange={(event) => handleChooseList(Number(event.target.value))}
                disabled={addingId !== null}
                className="min-h-10 w-full cursor-pointer appearance-none truncate bg-transparent pr-24 font-heading text-lg font-semibold text-white disabled:cursor-wait disabled:opacity-60"
              >
                {myLists.lists.map((list) => (
                  <option key={list.id} value={list.id} className="bg-surface text-navy">
                    {showListName(list.name, language)}
                  </option>
                ))}
              </select>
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

      <nav aria-label={t('search.categories')} className="flex flex-col gap-3">
        <ul className="flex flex-wrap gap-2">
          {MAIN_CATEGORIES.map((item) => (
            <li key={item.id}>
              <button
                type="button"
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
        <ul className="grid animate-fade grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {groupByComparisonGroup(current.products, language).flatMap((group) =>
            group.products.map((product) => renderProduct(product, group.title)),
          )}
        </ul>
      ) : sub?.flatList ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">{tCount('home.productCount', current.products.length)}</p>
          <ul className="grid animate-fade grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {sortProductsByStores(current.products).map((product) => renderProduct(product, titleOf.get(product.id) ?? ''))}
          </ul>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {groupByComparisonGroup(current.products, language).map((group) => (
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
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <ul className="grid animate-fade grid-cols-2 gap-3 border-t border-line p-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {group.products.map((product) => renderProduct(product, group.title))}
              </ul>
            </details>
          ))}
        </div>
      )}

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
