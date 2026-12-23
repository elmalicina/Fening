// Scan a barcode (barcode and scan): /scan
// A logged-in User takes a photo of the barcode on a package (or types the
// number). The reader (PaddleOCR, in the browser, like for receipts) reads the
// number printed under the stripes, and Fening shows the prices of that
// Product in each Store. Only numbers with a correct check digit are used, so
// a misread digit never shows a wrong Product (see barcodeFromText.ts).
// The photo never leaves the phone.
import { useEffect, useRef, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import TextField from '../components/TextField'
import ZoomableImage from '../components/ZoomableImage'
import { barcodesFromText } from '../lib/barcodeFromText'
import type { MessageKey } from '../i18n/bs'
import { useT } from '../lib/language'
import { addToCurrentList } from '../lib/namedLists'
import { loadPrices, loadStores, localDate } from '../lib/prices'
import { getProductByBarcode, productImage, type Product } from '../lib/products'
import { readPhotoText, type OcrStep } from '../lib/receiptOcr'
import { shrinkPhoto } from '../lib/receiptPhoto'
import { pricesByStore, type StorePrice } from '../lib/scanPrices'
import { useSession } from '../lib/useSession'
import { validateBarcode } from '../lib/validation'
import { showListName } from '../lib/listNames'

// What the page shows after a scan
type Outcome =
  | { kind: 'found'; barcode: string; product: Product; prices: StorePrice[] }
  | { kind: 'missing'; barcode: string } // a good barcode, but no Product has it
  | { kind: 'unreadable' } // no good barcode in the photo
  | { kind: 'failed'; text: string }

// What the page is busy with; null = nothing
type Busy = OcrStep | 'looking'

const BUSY_TEXT: Record<Busy, MessageKey> = {
  loading: 'scan.preparing',
  reading: 'scan.reading',
  looking: 'scan.looking',
}

// 3.3 → "3.30 KM"
const formatKM = (km: number) => `${km.toFixed(2)} KM`

function Scan() {
  const userId = useSession()?.user.id
  const { language, t } = useT()
  const fileInput = useRef<HTMLInputElement>(null)
  const reading = useRef<AbortController | null>(null) // the photo being read, to stop it
  const [busy, setBusy] = useState<Busy | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [typed, setTyped] = useState('')
  const [showProblem, setShowProblem] = useState(false) // after the first key press
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState<{ text: string; failed: boolean; listId?: number } | null>(null)

  // Leaving the page stops a reading that is still going (it uses a lot of memory)
  useEffect(() => () => reading.current?.abort(), [])

  // The first of these barcodes that a Product has is shown.
  async function lookUp(barcodes: string[]) {
    setBusy('looking')
    try {
      for (const barcode of barcodes) {
        const product = await getProductByBarcode(barcode)
        if (!product) continue
        const [prices, stores] = await Promise.all([loadPrices([product.id]), loadStores()])
        setOutcome({ kind: 'found', barcode, product, prices: pricesByStore(prices, stores, localDate(new Date())) })
        return
      }
      setOutcome({ kind: 'missing', barcode: barcodes[0] })
    } catch {
      setOutcome({ kind: 'failed', text: t('scan.lookFailed') })
    } finally {
      setBusy(null)
    }
  }

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same photo can be chosen again
    if (!file) return
    reading.current?.abort()
    const controller = new AbortController()
    reading.current = controller
    setOutcome(null)
    setAdded(null)
    setBusy('loading')
    try {
      let photo: Blob
      try {
        photo = await shrinkPhoto(file, language)
      } catch (e) {
        // the photo itself cannot be used: shrinkPhoto says why
        setOutcome({ kind: 'failed', text: (e as Error).message })
        setBusy(null)
        return
      }
      const rows = await readPhotoText(photo, setBusy, controller.signal)
      const barcodes = barcodesFromText(rows)
      if (barcodes.length === 0) {
        setOutcome({ kind: 'unreadable' })
        setBusy(null)
        return
      }
      await lookUp(barcodes)
    } catch (e) {
      if ((e as Error).name === 'AbortError') return // left the page, or chose another photo
      setOutcome({ kind: 'failed', text: t('scan.readFailed') })
      setBusy(null)
    }
  }

  const problem = typed.trim() === '' ? t('scan.typeBarcode') : validateBarcode(typed, language)

  async function handleTyped(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setShowProblem(true)
    if (problem || busy) return
    setOutcome(null)
    setAdded(null)
    await lookUp([typed.replace(/[\s-]/g, '')])
  }

  async function handleAdd(product: Product) {
    if (!userId) return
    setAdding(true)
    setAdded(null)
    try {
      const { list } = await addToCurrentList(userId, product.id)
      setAdded({ text: t('search.added', { product: product.name, list: showListName(list.name, language) }), failed: false, listId: list.id })
    } catch {
      setAdded({ text: t('search.addFailed'), failed: true })
    } finally {
      setAdding(false)
    }
  }

  function scanAnother() {
    setOutcome(null)
    setAdded(null)
    setTyped('')
    setShowProblem(false)
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">{t('scan.title')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('scan.intro')}
        </p>
      </div>

      {/* capture: on a phone this opens the camera; on a computer it opens the file chooser */}
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePhoto}
        className="hidden"
      />
      <Button type="button" onClick={() => fileInput.current?.click()} disabled={busy !== null} className="self-start">
        {t('scan.takePhoto')}
      </Button>

      <form onSubmit={handleTyped} className="flex flex-col gap-3 border border-line bg-surface p-4">
        <TextField
          label={t('scan.orType')}
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value)
            setShowProblem(true)
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder={t('scan.placeholder')}
          disabled={busy !== null}
          errors={showProblem && problem ? [problem] : []}
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={busy !== null || (showProblem && problem !== null)}
          className="self-start"
        >
          {t('scan.seePrices')}
        </Button>
      </form>

      {busy && (
        <p role="status" className="border border-line bg-surface p-4">
          {t(BUSY_TEXT[busy])}
        </p>
      )}

      {outcome?.kind === 'unreadable' && (
        <p role="alert" className="border border-danger bg-surface p-4 text-danger">
          {t('scan.unreadable')}
        </p>
      )}
      {outcome?.kind === 'failed' && (
        <p role="alert" className="border border-danger bg-surface p-4 text-danger">
          {outcome.text}
        </p>
      )}

      {outcome?.kind === 'missing' && (
        <section className="flex flex-col gap-2 border border-line bg-surface p-4">
          <h2 className="text-lg">{t('scan.notFound')}</h2>
          <p>
            {t('scan.noProductBefore')}
            <span className="font-price font-semibold">{outcome.barcode}</span>
            {t('scan.noProductAfter')}
          </p>
          <p>
            <Link to={`/submit/new?barcode=${outcome.barcode}`} className="font-semibold text-blue hover:underline">
              {t('scan.submitThis')}
            </Link>{' '}
            {t('scan.submitRest')}
          </p>
          <Button type="button" variant="secondary" onClick={scanAnother} className="self-start">
            {t('scan.another')}
          </Button>
        </section>
      )}

      {outcome?.kind === 'found' && (
        <section className="flex flex-col gap-4 border border-line bg-surface p-4">
          <div className="flex items-start gap-3">
            <ZoomableImage url={productImage(outcome.product)} name={outcome.product.name} />
            <div className="min-w-0">
              <h2 className="text-lg break-words">{outcome.product.name}</h2>
              <p className="text-sm text-muted">
                {[outcome.product.brand, outcome.product.size_label].filter(Boolean).join(' · ')}
              </p>
              <p className="text-sm text-muted">
                {t('scan.barcode')} <span className="font-price">{outcome.barcode}</span>
              </p>
            </div>
          </div>

          {outcome.prices.length === 0 ? (
            <p className="text-muted">{t('scan.noPrices')}</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {outcome.prices.map((row, index) => (
                <li key={row.storeId} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="min-w-0">
                    <span className="font-semibold">{row.storeName}</span>
                    {index === 0 && outcome.prices.length > 1 && row.inStock !== false && (
                      <span className="ml-2 text-xs font-semibold tracking-wide text-blue uppercase">{t('compare.cheapest')}</span>
                    )}
                    <span className="block text-xs text-muted">
                      {[
                        row.onSale ? t('scan.onSale') : null,
                        row.inStock === false ? t('compare.outOfStock') : null,
                        row.outdated ? t('scan.outdated') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span className={`font-price text-xl font-semibold ${index === 0 ? 'text-blue' : ''}`}>
                    {formatKM(row.price)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={() => handleAdd(outcome.product)} disabled={adding}>
              {adding ? t('search.adding') : t('scan.addToMine')}
            </Button>
            <Link
              to={`/compare?product=${outcome.product.id}`}
              className="text-sm font-semibold text-blue hover:underline"
            >
              {t('search.compare')}
            </Link>
            <Button type="button" variant="secondary" onClick={scanAnother}>
              {t('scan.another')}
            </Button>
          </div>
          {added && (
            <p
              role={added.failed ? 'alert' : 'status'}
              className={added.failed ? 'text-danger' : 'font-semibold text-blue'}
            >
              {added.text}
              {added.listId !== undefined && (
                <>
                  {' '}
                  <Link to={`/lists/${added.listId}`} className="underline">
                    {t('scan.openList')}
                  </Link>
                </>
              )}
            </p>
          )}
        </section>
      )}
    </div>
  )
}

export default Scan
