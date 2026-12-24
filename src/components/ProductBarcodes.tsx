// The "Barcodes" tab of the Admin area (barcode and scan).
//
// The Admin searches a Product by name, then types its barcode (the number
// under the stripes on the package), changes it, or removes it. A User can
// then scan the barcode on the Scan page and see the prices. The next
// `npm run match` keeps a barcode typed here (keepStoredBarcodes).
import { useState, type SubmitEvent } from 'react'
import Button from './Button'
import TextField from './TextField'
import ZoomableImage from './ZoomableImage'
import { useT } from '../lib/language'
import { setProductBarcode } from '../lib/productBarcode'
import { productImage, searchProducts, type Product } from '../lib/products'
import { validateBarcode } from '../lib/validation'

// Enough to find a Product; a longer list asks for a more exact search
const MAX_SHOWN = 20

type Found = { text: string; products: Product[]; failed: boolean }

function ProductBarcodes() {
  const [found, setFound] = useState<Found | null>(null)
  const [searching, setSearching] = useState(false)
  const { t, tCount } = useT()

  async function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('search')).trim()
    if (!text) return
    setSearching(true)
    try {
      setFound({ text, products: await searchProducts(text), failed: false })
    } catch {
      setFound({ text, products: [], failed: true })
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {t('barcodes.intro')}
      </p>
      <form onSubmit={handleSearch} role="search" className="flex gap-2">
        <input
          type="search"
          name="search"
          aria-label={t('barcodes.searchLabel')}
          placeholder={t('barcodes.placeholder')}
          className="min-h-12 min-w-0 flex-1 border border-line-strong bg-surface px-4 placeholder:text-muted"
        />
        <Button type="submit" variant="secondary" disabled={searching}>
          {searching ? t('barcodes.searching') : t('search.submit')}
        </Button>
      </form>

      {found?.failed && (
        <p role="alert" className="text-danger">
          {t('barcodes.searchFailed')}
        </p>
      )}
      {found && !found.failed && found.products.length === 0 && (
        <p role="status" className="border border-line bg-surface p-5">
          {t('barcodes.noMatch', { text: found.text })}
        </p>
      )}
      {found && found.products.length > 0 && (
        <>
          <h2 className="text-lg">
            {found.products.length > MAX_SHOWN
              ? t('barcodes.tooMany', { products: tCount('home.productCount', found.products.length), max: MAX_SHOWN })
              : tCount('home.productCount', found.products.length)}
          </h2>
          <ul className="flex flex-col gap-3">
            {found.products.slice(0, MAX_SHOWN).map((product) => (
              <li key={product.id}>
                <BarcodeCard product={product} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function BarcodeCard({ product }: { product: Product }) {
  const [saved, setSaved] = useState(product.barcode) // the barcode in the database now
  const [typed, setTyped] = useState('')
  const [showProblem, setShowProblem] = useState(false) // after the first key press, like the sign-up form
  const [busy, setBusy] = useState(false) // disables the buttons, so it is saved only once
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const { language, t } = useT()

  const problem = typed.trim() === '' ? t('scan.typeBarcode') : validateBarcode(typed, language)

  async function save(barcode: string | null, message: string) {
    setBusy(true)
    setError(null)
    setDone(null)
    try {
      await setProductBarcode(product.id, barcode, language)
      setSaved(barcode && barcode.replace(/[\s-]/g, ''))
      setTyped('')
      setShowProblem(false)
      setDone(message)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setShowProblem(true)
    if (problem) return
    save(typed, t('barcodes.saved'))
  }

  return (
    <article className="flex flex-col gap-3 border border-line bg-surface p-5">
      <div className="flex items-start gap-3">
        <ZoomableImage url={productImage(product)} name={product.name} />
        <div className="min-w-0">
          <p className="font-heading font-semibold break-words">{product.name}</p>
          <p className="text-sm text-muted">{[product.brand, product.size_label].filter(Boolean).join(' · ')}</p>
          <p className="mt-1 text-sm">
            {t('barcodes.current')} <span className="font-price font-semibold">{saved ?? t('barcodes.none')}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-3">
        <TextField
          label={saved ? t('barcodes.new') : t('scan.barcode')}
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value)
            setShowProblem(true)
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder={t('field.barcodePlaceholder')}
          disabled={busy}
          errors={(showProblem && problem ? [problem] : []).concat(error ? [error] : [])}
        />
        {done && (
          <p role="status" className="text-sm font-semibold text-blue">
            {done}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy || (showProblem && problem !== null)}>
            {busy ? t('common.saving') : saved ? t('barcodes.change') : t('barcodes.save')}
          </Button>
          {saved && (
            <Button type="button" variant="secondary" onClick={() => save(null, t('barcodes.removed'))} disabled={busy}>
              {t('barcodes.remove')}
            </Button>
          )}
        </div>
      </form>
    </article>
  )
}

export default ProductBarcodes
