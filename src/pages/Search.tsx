// Search and category browsing, without prices. Works without logging in.
// What is being looked for is kept in the address (/search?q=meggle or
// /search?category=kafa), so the browser's Back button returns to the results.
import { useEffect, useState, type SubmitEvent } from 'react'
import { useSearchParams } from 'react-router'
import Button from '../components/Button'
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
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl sm:text-3xl">Search products</h1>

      <form onSubmit={handleSubmit} role="search" className="flex gap-2">
        {/* key={q}: refill the box when the address changes (Back button) */}
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          aria-label="Search by product or brand"
          placeholder="Product or brand"
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-3 placeholder:text-muted"
        />
        <Button type="submit">Search</Button>
      </form>

      <nav aria-label="Categories">
        <ul className="flex flex-wrap gap-2">
          {CATEGORIES.map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => setParams({ category: id })}
                aria-pressed={id === category}
                className="min-h-10 rounded-lg border border-line bg-surface px-3 text-sm font-medium transition-colors hover:border-line-strong aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {!requestKey ? (
        <p className="text-muted">Search for a product or brand, or pick a category.</p>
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
        <div className="flex flex-col gap-6">
          {groupByComparisonGroup(current.products).map((group) => (
            <section key={group.key}>
              <h2 className="mb-2 text-lg">{group.title}</h2>
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                {group.products.map((product) => (
                  <li key={product.id} className="px-4 py-3">
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-muted">
                      {[product.brand, product.size_label].filter(Boolean).join(' · ')}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

export default Search
