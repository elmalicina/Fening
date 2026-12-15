// Search and category browsing, without prices. Works without logging in.
// What is being looked for is kept in the address (/search?q=meggle or
// /search?category=kafa), so the browser's Back button returns to the results.
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '../components/Button'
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
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {/* sticky: the title row stays just below the app header while scrolling
          (top-14 / lg:top-16 = the header's height), so "My list" is always
          in reach. bg-page hides the results that scroll underneath;
          -mx-4 px-4 lets that background reach the screen edges on phones. */}
      <div className="sticky top-14 z-5 -mx-4 flex items-center justify-between gap-4 bg-page px-4 py-2 lg:top-16">
        <h1 className="text-2xl sm:text-3xl">Search products</h1>
        <Link
          to="/list"
          className="flex min-h-11 items-center font-semibold whitespace-nowrap text-blue hover:underline"
        >
          My list ({itemCount})
        </Link>
      </div>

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
        <div className="flex flex-col gap-2">
          {groupByComparisonGroup(current.products).map((group) => (
            // <details> opens and closes on click by itself, closed at first.
            // requestKey in the key: a new search starts with closed groups.
            <details
              key={`${requestKey}:${group.key}`}
              className="group rounded-xl border border-line bg-surface open:border-navy"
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
              <ul className="divide-y divide-line border-t border-line px-4">
                {group.products.map((product) => {
                  const quantity =
                    guestList.items.find((item) => item.productId === product.id)?.quantity ?? 0
                  return (
                    <li key={product.id} className="flex gap-3 py-3">
                      <ProductImage url={productImage(product)} />
                      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-muted">
                          {[product.brand, product.size_label].filter(Boolean).join(' · ')}
                        </p>
                        <Button
                          variant="secondary"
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
                          className="mt-1 text-sm"
                        >
                          {quantity > 0 ? `Add one more (${quantity} in list)` : 'Add to list'}
                        </Button>
                        {/* "Compare this product": the comparison page for just this one */}
                        <Link
                          to={`/compare?product=${product.id}`}
                          className="text-sm font-semibold text-blue hover:underline"
                        >
                          Compare prices
                        </Link>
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
