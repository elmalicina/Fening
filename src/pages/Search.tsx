// Search and category browsing, without prices. Works without logging in.
// What is being looked for is kept in the address (/search?q=meggle or
// /search?category=kafa), so the browser's Back button returns to the results.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CATEGORIES } from '../lib/categories'
import {
  groupByComparisonGroup,
  productsInCategory,
  searchProducts,
  type Product,
} from '../lib/products'

function Search() {
  const [params, setParams] = useSearchParams()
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
      <Link to="/" className="underline">
        Home
      </Link>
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
          className="min-w-0 flex-1 rounded border p-2"
        />
        <button type="submit" className="rounded bg-black p-2 text-white">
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
            className="rounded border px-3 py-1 aria-pressed:bg-black aria-pressed:text-white"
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
        groupByComparisonGroup(current.products).map((group) => (
          <section key={group.key}>
            <h2 className="font-bold">{group.title}</h2>
            <ul>
              {group.products.map((product) => (
                <li key={product.id} className="border-b py-2">
                  <p>{product.name}</p>
                  <p className="text-sm text-gray-600">
                    {[product.brand, product.size_label].filter(Boolean).join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

export default Search
