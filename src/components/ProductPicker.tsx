// Ticket 17: finds one existing Product by search, for one receipt line.
// Besides the Product it also loads which Stores have an online price for it,
// because those cannot get a submitted price.
import { useId, useState } from 'react'
import { searchProducts, type Product } from '../lib/products'
import type { PickedProduct } from '../lib/receiptForm'
import { storesWithScrapedPrice } from '../lib/submissions'
import Button from './Button'

const SHOWN = 8 // more than this is too long inside one receipt line

function ProductPicker({
  picked,
  onPick,
  error,
}: {
  picked: PickedProduct | null
  onPick: (product: PickedProduct | null) => void
  error?: string
}) {
  const errorId = useId()
  const [text, setText] = useState('')
  const [results, setResults] = useState<Product[] | null>(null) // null = not searched yet
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function search() {
    if (!text.trim() || busy) return
    setBusy(true)
    setFailed(false)
    try {
      setResults(await searchProducts(text))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  async function pick(product: Product) {
    setBusy(true)
    setFailed(false)
    try {
      const stores = await storesWithScrapedPrice(product.id)
      onPick({ id: product.id, name: product.name, details: details(product), onlineStores: [...stores] })
      setResults(null)
      setText('')
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  if (picked)
    return (
      <div className="flex flex-col gap-1.5">
        <span className="font-medium">Product</span>
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-page px-3 py-2">
          <div className="min-w-0">
            <p className="font-medium break-words">{picked.name}</p>
            <p className="text-sm text-muted">{picked.details}</p>
          </div>
          <button
            type="button"
            onClick={() => onPick(null)}
            className="min-h-11 text-sm font-semibold text-blue hover:underline"
          >
            Change
          </button>
        </div>
        {error && (
          <span role="alert" className="text-sm text-danger">
            {error}
          </span>
        )}
      </div>
    )

  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex flex-col gap-1.5">
        <span className="font-medium">Find the product</span>
        <span className="flex gap-2">
          <input
            type="search"
            value={text}
            placeholder="mlijeko meggle"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault() // Enter searches; it must not send the whole receipt
              search()
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className="min-h-12 min-w-0 flex-1 border border-line-strong bg-surface px-3 text-navy transition-colors placeholder:text-muted focus:border-navy aria-invalid:border-danger"
          />
          <Button type="button" variant="secondary" onClick={search} disabled={busy}>
            {busy ? 'Wait…' : 'Search'}
          </Button>
        </span>
      </label>
      {error && (
        <span id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </span>
      )}
      {failed && (
        <span role="alert" className="text-sm text-danger">
          Couldn’t load the products. Try again.
        </span>
      )}
      {results && (
        <div role="status" className="text-sm text-muted">
          {results.length === 0
            ? 'Nothing found. Try fewer words, or choose “New product”.'
            : results.length > SHOWN
              ? `Showing ${SHOWN} of ${results.length}. Add a word to find the right one.`
              : 'Choose the product from the receipt:'}
        </div>
      )}
      {results && results.length > 0 && (
        <ul className="divide-y divide-line border border-line bg-surface">
          {results.slice(0, SHOWN).map((product) => (
            <li key={product.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => pick(product)}
                className="min-h-12 w-full px-3 py-2 text-left hover:bg-page"
              >
                <span className="block font-medium break-words">{product.name}</span>
                <span className="block text-sm text-muted">{details(product)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function details(product: Product): string {
  return [product.brand, product.size_label].filter(Boolean).join(' · ')
}

export default ProductPicker
