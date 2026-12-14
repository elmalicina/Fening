// Search and category browsing, without prices. Works without logging in.
// What is being looked for is kept in the address (/search?q=meggle or
// /search?category=kafa), so the browser's Back button returns to the results.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import ProductImage from '../components/ProductImage.tsx'
import { CATEGORIES } from '../lib/categories'
import {
  groupByComparisonGroup,
  productImage,
  productsInCategory,
  searchProducts,
  type Product,
} from '../lib/products'
import { useGuestList } from '../lib/useGuestList'

function Search() {
  const [params, setParams] = useSearchParams()
  const guestList = useGuestList()
  const itemCount = guestList.items.reduce((sum, item) => sum + item.quantity, 0)
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''

  // The answer remembers which request it belongs to (requestKey), so an old
  // answer is never shown for a new search.
  const requestKey = q || category ? `${q}|${category}` : ''
  const [result, setResult] = useState<{
    requestKey: string
    products: Product[]
    failed: boolean
  } | null>(null)

  useEffect(() => {
    if (!requestKey) return
    let cancelled = false // ignore the answer if the search changed meanwhile

    const request = q ? searchProducts(q) : productsInCategory(category)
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
  }, [requestKey, q, category])

  const current = result?.requestKey === requestKey ? result : null

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('q')).trim()
    setParams(text ? { q: text } : {})
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between">
        <Link to="/" className="text-sm text-emerald-700">
          ← Home
        </Link>
        <Link to="/list" className="text-sm text-emerald-700 underline">
          My list ({itemCount})
        </Link>
      </div>
      <h1 className="text-2xl font-bold">Search products</h1>

      <form onSubmit={handleSubmit} className="flex gap-2">
        {/* key={q}: refill the box when the address changes (Back button) */}
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          aria-label="Search by product or brand"
          placeholder="Product or brand"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2"
        />
        <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-white">
          Search
        </button>
      </form>

      <nav aria-label="Categories" className="flex flex-wrap gap-2">
        {CATEGORIES.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            onClick={() => setParams({ category: id })}
            aria-pressed={id === category}
            className="rounded-full border border-gray-300 px-3 py-1 text-sm aria-pressed:border-emerald-700 aria-pressed:bg-emerald-700 aria-pressed:text-white"
          >
            {name}
          </button>
        ))}
      </nav>

      {!requestKey ? null : !current ? (
        <p role="status">Loading...</p>
      ) : current.failed ? (
        <p role="alert">Could not load products. Please try again later.</p>
      ) : current.products.length === 0 ? (
        <p role="status">No products found.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {groupByComparisonGroup(current.products).map((group) => (
            // <details> opens and closes on click by itself, closed at first.
            // requestKey in the key: a new search starts with closed cards.
            <details
              key={`${requestKey}:${group.key}`}
              className="rounded-lg border border-gray-200 shadow-sm open:border-emerald-700"
            >
              <summary className="cursor-pointer px-3 py-2">
                <span className="font-semibold">{group.title}</span>
                <span className="block text-sm text-gray-500">
                  {group.products.length === 1 ? '1 product' : `${group.products.length} products`}
                </span>
              </summary>
              <ul className="divide-y divide-gray-100 border-t border-gray-200 px-3">
                {group.products.map((product) => {
                  const quantity =
                    guestList.items.find((item) => item.productId === product.id)?.quantity ?? 0
                  return (
                    <li key={product.id} className="flex gap-3 py-2">
                      <ProductImage url={productImage(product)} />
                      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                        <p>{product.name}</p>
                        <p className="text-sm text-gray-500">
                          {[product.brand, product.size_label].filter(Boolean).join(' · ')}
                        </p>
                        <button
                          type="button"
                          // A copy of what the list page shows; the group title is the variant
                          onClick={() =>
                            guestList.add({
                              productId: product.id,
                              name: product.name,
                              brand: product.brand,
                              sizeLabel: product.size_label,
                              variant: group.title,
                            })
                          }
                          className="rounded-lg border border-emerald-700 px-3 py-1 text-sm text-emerald-700"
                        >
                          {quantity > 0 ? `Add one more (${quantity} in list)` : 'Add to list'}
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </details>
          ))}
        </div>
      )}
    </div>
  )
}

export default Search
