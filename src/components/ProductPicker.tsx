// Ticket 17: finds one existing Product for one receipt line, by search or from
// the suggestions above the search (ticket 18).
// Besides the Product it also loads which Stores have an online price for it,
// because those cannot get a submitted price.
import { useId, useState } from 'react'
import { useT } from '../lib/language'
import { searchProducts, type Product } from '../lib/products'
import type { PickedProduct } from '../lib/receiptForm'
import { storesWithScrapedPrice } from '../lib/submissions'
import Button from './Button'

const SHOWN = 8 // more than this is too long inside one receipt line

function ProductPicker({
  picked,
  suggestions,
  fromAlias = false,
  onRetrySuggestions,
  onPick,
  error,
}: {
  picked: PickedProduct | null
  suggestions: Product[] | 'loading' | 'failed' | null // most likely first; null = only the search
  fromAlias?: boolean // the first suggestion was approved for this name before (ticket 19)
  onRetrySuggestions: () => void
  onPick: (product: PickedProduct | null) => void
  error?: string
}) {
  const errorId = useId()
  const { t } = useT()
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
        <span className="font-medium">{t('picker.product')}</span>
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
            {t('search.change')}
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
      {/* search results take the place of the suggestions */}
      {suggestions && !results && (
        <div className="mb-3 flex flex-col gap-1.5">
          {suggestions === 'loading' ? (
            <p role="status" className="text-sm text-muted">
              {t('picker.lookingSuggestions')}
            </p>
          ) : suggestions === 'failed' ? (
            <p role="alert" className="text-sm text-danger">
              {t('picker.suggestionsFailed')}{' '}
              <button type="button" onClick={onRetrySuggestions} className="min-h-11 font-semibold underline">
                {t('picker.tryAgain')}
              </button>{' '}
              {t('picker.orSearch')}
            </p>
          ) : suggestions.length === 0 ? (
            <p className="text-sm text-muted">{t('picker.noSuggestions')}</p>
          ) : (
            <>
              <p className="font-medium">{t('picker.isItOne')}</p>
              {fromAlias && (
                <p className="text-sm text-muted">{t('picker.fromAlias')}</p>
              )}
              <ProductChoices products={suggestions} disabled={busy} onPick={pick} />
              <p className="text-sm text-muted">{t('picker.ifNot')}</p>
            </>
          )}
        </div>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="font-medium">{t('picker.find')}</span>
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
            {busy ? t('picker.wait') : t('search.submit')}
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
          {t('picker.loadFailed')}
        </span>
      )}
      {results && (
        <div role="status" className="text-sm text-muted">
          {results.length === 0
            ? t('picker.nothing')
            : results.length > SHOWN
              ? t('picker.showing', { shown: SHOWN, total: results.length })
              : t('picker.choose')}
        </div>
      )}
      {results && results.length > 0 && (
        <ProductChoices products={results.slice(0, SHOWN)} disabled={busy} onPick={pick} />
      )}
    </div>
  )
}

// A list of Products; clicking one picks it
function ProductChoices({
  products,
  disabled,
  onPick,
}: {
  products: Product[]
  disabled: boolean
  onPick: (product: Product) => void
}) {
  return (
    <ul className="divide-y divide-line border border-line bg-surface">
      {products.map((product) => (
        <li key={product.id}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(product)}
            className="min-h-12 w-full px-3 py-2 text-left hover:bg-page"
          >
            <span className="block font-medium break-words">{product.name}</span>
            <span className="block text-sm text-muted">{details(product)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function details(product: Product): string {
  return [product.brand, product.size_label].filter(Boolean).join(' · ')
}

export default ProductPicker
