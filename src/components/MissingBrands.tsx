// The "Missing brands" tab of the Admin area (ticket 20).
//
// Lists the Products that have no brand. For each one the Admin picks a brand
// (suggestions come from the name), types a new brand, or says "no brand, on
// purpose" (for example fruit and vegetables). The choice is kept: the next
// `npm run match` never changes it, and the Product leaves this list.
import { useEffect, useState, type SubmitEvent } from 'react'
import Button from './Button'
import ZoomableImage from './ZoomableImage'
import TextField from './TextField'
import {
  PAGE_SIZE,
  addBrand,
  loadBrandlessProducts,
  loadBrands,
  markNoBrand,
  setProductBrand,
  type BrandlessProduct,
} from '../lib/brandAdmin'
import { findBrand, suggestBrands, type Brand } from '../lib/brands'
import { categoryName } from '../lib/categories'
import { useT } from '../lib/language'
import { validateBrand } from '../lib/validation'

type Loaded = { rows: BrandlessProduct[]; total: number; failed: boolean }

function MissingBrands() {
  const [brands, setBrands] = useState<Brand[] | null>(null)
  const [filter, setFilter] = useState('') // what the list is filtered by
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [message, setMessage] = useState<string | null>(null) // what the last save did
  const { t, tCount } = useT()

  // The brands are loaded once, when the tab opens
  useEffect(() => {
    let cancelled = false // ignore the answer if the tab was closed meanwhile
    loadBrands().then(
      (list) => {
        if (!cancelled) setBrands(list)
      },
      () => {
        if (!cancelled) setBrands([])
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  // The list is read again when the filter or the number of rows shown changes
  useEffect(() => {
    let cancelled = false
    loadBrandlessProducts(filter, limit).then(
      (result) => {
        if (!cancelled) setLoaded({ ...result, failed: false })
      },
      () => {
        if (!cancelled) setLoaded({ rows: [], total: 0, failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [filter, limit])

  function handleFilter(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoaded(null)
    setLimit(PAGE_SIZE)
    setFilter(String(new FormData(event.currentTarget).get('filter')).trim())
  }

  // A saved Product leaves the list straight away (a copy, so React sees the change)
  function handleSaved(product: BrandlessProduct, text: string, newBrand: Brand | null) {
    if (newBrand) setBrands((current) => [...(current ?? []), newBrand].sort((a, b) => a.name.localeCompare(b.name, 'bs')))
    setLoaded((current) =>
      current ? { ...current, rows: current.rows.filter((row) => row.id !== product.id), total: current.total - 1 } : current,
    )
    setMessage(`“${product.name}”: ${text}`)
  }

  if (!brands || !loaded)
    return (
      <p role="status" className="text-muted">
        {t('brands.loadingMissing')}
      </p>
    )
  if (loaded.failed)
    return (
      <p role="alert" className="text-danger">
        {t('brands.productsFailed')}
      </p>
    )

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleFilter} role="search" className="flex gap-2">
        <input
          type="search"
          name="filter"
          defaultValue={filter}
          aria-label={t('brands.filterMissing')}
          placeholder={t('brands.filterByName')}
          className="min-h-12 min-w-0 flex-1 border border-line-strong bg-surface px-4 placeholder:text-muted"
        />
        <Button type="submit" variant="secondary">
          {t('brands.filter')}
        </Button>
      </form>

      {message && (
        <p role="status" className="border border-line bg-surface p-5">
          {message}
        </p>
      )}

      {loaded.rows.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-5">
          {filter ? t('brands.noMatchFilter') : t('brands.allHave')}
        </p>
      ) : (
        <>
          <h2 className="text-lg">
            {tCount('brands.without', loaded.total)}
          </h2>
          <ul className="flex flex-col gap-3">
            {loaded.rows.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} brands={brands} onSaved={handleSaved} />
              </li>
            ))}
          </ul>
          {loaded.total > loaded.rows.length && (
            <Button type="button" variant="secondary" className="self-start" onClick={() => setLimit(limit + PAGE_SIZE)}>
              {t('brands.showMore', { count: loaded.total - loaded.rows.length })}
            </Button>
          )}
        </>
      )}
    </div>
  )
}

function ProductCard({
  product,
  brands,
  onSaved,
}: {
  product: BrandlessProduct
  brands: Brand[]
  onSaved: (product: BrandlessProduct, text: string, newBrand: Brand | null) => void
}) {
  const [typed, setTyped] = useState('')
  const { language, t } = useT()
  const [busy, setBusy] = useState(false) // disables the buttons, so it is saved only once
  const [error, setError] = useState<string | null>(null)

  const existing = findBrand(typed, brands)
  const isNew = typed.trim() !== '' && !existing
  const suggestions = suggestBrands(product.name, brands)

  async function save() {
    const problem = validateBrand(typed, language)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError(null)
    try {
      // a brand that is not in the list yet is added first
      const brand = existing ?? (await addBrand(typed, language))
      await setProductBrand(product.id, brand.name, language)
      onSaved(
        product,
        existing ? t('brands.setTo', { brand: brand.name }) : t('brands.setToNew', { brand: brand.name }),
        existing ? null : brand,
      )
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  async function saveNone() {
    setBusy(true)
    setError(null)
    try {
      await markNoBrand(product.id, language)
      onSaved(product, t('brands.markedNone'), null)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <article className="flex flex-col gap-3 border border-line bg-surface p-5">
      <div className="flex items-start gap-3">
        <ZoomableImage url={product.imageUrl} name={product.name} />
        <div className="min-w-0">
          <p className="font-heading font-semibold break-words">{product.name}</p>
          <p className="text-sm text-muted">
            {[categoryName(product.category, language), product.sizeLabel].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">{t('brands.maybe')}</span>
          {suggestions.map((brand) => (
            <button
              key={brand.id}
              type="button"
              onClick={() => setTyped(brand.name)}
              disabled={busy}
              className="min-h-9 border border-line bg-page px-3 text-sm font-semibold transition-colors hover:border-navy"
            >
              {brand.name}
            </button>
          ))}
        </div>
      )}

      {/* the list shows every brand while typing (the browser filters it) */}
      <TextField
        label={t('field.brand')}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        list={`brands-for-${product.id}`}
        disabled={busy}
        errors={error ? [error] : []}
      />
      <datalist id={`brands-for-${product.id}`}>
        {brands.map((brand) => (
          <option key={brand.id} value={brand.name} />
        ))}
      </datalist>
      {isNew && <p className="text-sm text-muted">{t('brands.notInList', { brand: typed.trim() })}</p>}

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={save} disabled={busy || typed.trim() === ''}>
          {busy ? t('common.saving') : isNew ? t('brands.addAndSave') : t('brands.save')}
        </Button>
        <Button type="button" variant="secondary" onClick={saveNone} disabled={busy}>
          {t('brands.noBrand')}
        </Button>
      </div>
    </article>
  )
}

export default MissingBrands
