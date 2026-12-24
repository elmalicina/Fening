// The "Brands" tab of the Admin area (ticket 20, part 3).
//
// Lists every brand with its spellings (the ways the brand is written in Store
// names). An Admin can add a spelling, for example "pomorzanka" for Pomorze.
// The next `npm run match` uses it to find the brand in more Products.
import { useEffect, useState, type SubmitEvent } from 'react'
import Button from './Button'
import TextField from './TextField'
import { countProductsWithSpelling, loadBrands, saveSpellings } from '../lib/brandAdmin'
import { checkNewSpelling, type Brand } from '../lib/brands'
import { useT } from '../lib/language'
import { foldSearch } from '../lib/products'

function BrandSpellings() {
  const [brands, setBrands] = useState<Brand[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [filter, setFilter] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const { t } = useT()

  useEffect(() => {
    let cancelled = false // ignore the answer if the tab was closed meanwhile
    loadBrands().then(
      (list) => {
        if (!cancelled) setBrands(list)
      },
      () => {
        if (!cancelled) setFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  if (failed)
    return (
      <p role="alert" className="text-danger">
        {t('brands.loadFailed')}
      </p>
    )
  if (!brands)
    return (
      <p role="status" className="text-muted">
        {t('brands.loading')}
      </p>
    )

  const wanted = foldSearch(filter).trim()
  const shown = wanted ? brands.filter((brand) => foldSearch(brand.name).includes(wanted)) : brands

  function handleSaved(brand: Brand, spelling: string) {
    setBrands((current) => (current ?? []).map((item) => (item.id === brand.id ? { ...item, aliases: [...item.aliases, spelling] } : item)))
    setMessage(t('brands.added', { spelling, brand: brand.name }))
  }

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        aria-label={t('brands.filterBrands')}
        placeholder={t('brands.filterBrandsPlaceholder')}
        className="min-h-12 border border-line-strong bg-surface px-4 placeholder:text-muted"
      />
      {message && (
        <p role="status" className="border border-line bg-surface p-5">
          {message}
        </p>
      )}
      {shown.length === 0 ? (
        <p role="status" className="border border-line bg-surface p-5">
          {t('brands.noBrandMatch')}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((brand) => (
            <li key={brand.id}>
              <BrandCard brand={brand} brands={brands} onSaved={handleSaved} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function BrandCard({
  brand,
  brands,
  onSaved,
}: {
  brand: Brand
  brands: Brand[]
  onSaved: (brand: Brand, spelling: string) => void
}) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const { language, t } = useT()

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const check = checkNewSpelling(typed, brand, brands, language)
    if (!check.ok) {
      setError(check.error)
      setPreview(null)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const count = await countProductsWithSpelling(check.spelling).catch(() => null)
      await saveSpellings(brand.id, [...brand.aliases, check.spelling], language)
      setTyped('')
      setPreview(count === null ? null : t('brands.about', { count }))
      onSaved(brand, check.spelling)
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  return (
    <article className="flex flex-col gap-3 border border-line bg-surface p-5">
      <p className="font-heading font-semibold break-words">{brand.name}</p>
      <ul className="flex flex-wrap gap-2" aria-label={t('brands.spellingsOf', { brand: brand.name })}>
        {brand.aliases.map((alias) => (
          <li key={alias} className="border border-line bg-page px-3 py-1 text-sm">
            {alias}
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <TextField
          label={t('brands.newSpelling', { brand: brand.name })}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={busy}
          errors={error ? [error] : []}
        />
        <Button type="submit" variant="secondary" className="self-start" disabled={busy || typed.trim() === ''}>
          {busy ? t('common.saving') : t('brands.addSpelling')}
        </Button>
      </form>
      {preview && <p className="text-sm text-muted">{preview}</p>}
    </article>
  )
}

export default BrandSpellings
