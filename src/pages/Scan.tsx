// Scan a barcode (barcode and scan): /scan
// A logged-in User takes a photo of the barcode on a package, chooses a
// picture they already have, or types the number. A barcode reader (in the
// browser) reads the stripes, and Fening shows the prices of that Product in
// each Store. Only numbers with a correct check digit are used, so a misread
// never shows a wrong Product (see validBarcodes.ts). The picture never
// leaves the device.
import { useEffect, useRef, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import Mascot from '../components/Mascot'
import TextField from '../components/TextField'
import ZoomableImage from '../components/ZoomableImage'
import { readBarcodesFromPictures } from '../lib/barcodeFromPicture'
import type { MessageKey } from '../i18n/bs'
import { useT } from '../lib/language'
import { addToCurrentList } from '../lib/namedLists'
import { loadPrices, loadStores, localDate } from '../lib/prices'
import { getProductByBarcode, productImage, type Product } from '../lib/products'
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
type Busy = 'reading' | 'looking'

const BUSY_TEXT: Record<Busy, MessageKey> = {
  reading: 'scan.reading',
  looking: 'scan.looking',
}

// 3.3 → "3.30 KM"
const formatKM = (km: number) => `${km.toFixed(2)} KM`

function Scan() {
  const userId = useSession()?.user.id
  const { language, t } = useT()
  const cameraInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)
  const typedForm = useRef<HTMLFormElement>(null)
  const latestPicture = useRef(0) // numbers the pictures, so an old answer never replaces a newer one
  const [busy, setBusy] = useState<Busy | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [typedOpen, setTypedOpen] = useState(false) // the box for typing the number is hidden until asked for
  const [typed, setTyped] = useState('')
  const [showProblem, setShowProblem] = useState(false) // after the first key press
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState<{ text: string; failed: boolean; listId?: number } | null>(null)

  // Opening the box for the number puts the cursor in it
  useEffect(() => {
    if (typedOpen) typedForm.current?.querySelector('input')?.focus()
  }, [typedOpen])

  // Leaving the page: an answer that arrives later is ignored
  useEffect(
    () => () => {
      latestPicture.current++
    },
    [],
  )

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
    const mine = ++latestPicture.current
    setOutcome(null)
    setAdded(null)
    setBusy('reading')
    try {
      let smaller: Blob
      try {
        smaller = await shrinkPhoto(file, language)
      } catch (e) {
        // the file cannot be used as a picture: shrinkPhoto says why
        if (mine === latestPicture.current) {
          setOutcome({ kind: 'failed', text: (e as Error).message })
          setBusy(null)
        }
        return
      }
      // the picture as it is first; if no barcode is found, the smaller copy
      const barcodes = await readBarcodesFromPictures([file, smaller])
      if (mine !== latestPicture.current) return // left the page, or chose another picture
      if (barcodes.length === 0) {
        setOutcome({ kind: 'unreadable' })
        setBusy(null)
        return
      }
      await lookUp(barcodes)
    } catch {
      if (mine !== latestPicture.current) return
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
      setAdded({
        text: t('search.added', { product: product.name, list: showListName(list.name, language) }),
        failed: false,
        listId: list.id,
      })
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
    setTypedOpen(false)
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">{t('scan.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('scan.intro')}</p>
      </div>

      {/* What a picture the reader can use looks like */}
      <section aria-labelledby="scan-tips" className="border border-line bg-surface p-5">
        <h2 id="scan-tips" className="text-base">
          {t('scan.tipsTitle')}
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>{t('scan.tip1')}</li>
          <li>{t('scan.tip2')}</li>
          <li>{t('scan.tip3')}</li>
          <li>{t('scan.tip4')}</li>
          <li>{t('scan.tip5')}</li>
        </ul>
      </section>

      {/* capture: on a phone the first one opens the camera (on a computer, the file chooser);
          the second always opens the gallery or the file chooser */}
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePhoto}
        className="hidden"
      />
      <input ref={galleryInput} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => cameraInput.current?.click()} disabled={busy !== null}>
          {t('scan.takePhoto')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => galleryInput.current?.click()}
          disabled={busy !== null}
        >
          {t('scan.choosePicture')}
        </Button>
        {/* shows or hides the box below, on this same page */}
        <Button
          type="button"
          variant="secondary"
          onClick={() => setTypedOpen((open) => !open)}
          aria-expanded={typedOpen}
          aria-controls="scan-typed"
          className={typedOpen ? 'border-blue text-blue' : ''}
        >
          {t('scan.typeNumber')}
        </Button>
      </div>

      <form
        id="scan-typed"
        ref={typedForm}
        hidden={!typedOpen}
        onSubmit={handleTyped}
        className="flex flex-col gap-3 border border-line bg-surface p-5"
      >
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
        <p role="status" className="border border-line bg-surface p-5">
          {t(BUSY_TEXT[busy])}
        </p>
      )}

      {outcome?.kind === 'unreadable' && (
        <p role="alert" className="border border-danger bg-surface p-5 text-danger">
          {t('scan.unreadable')}
        </p>
      )}
      {outcome?.kind === 'failed' && (
        <p role="alert" className="border border-danger bg-surface p-5 text-danger">
          {outcome.text}
        </p>
      )}

      {outcome?.kind === 'missing' && (
        <div>
          <Mascot pose="thinking" className="ml-6 h-28" />
          <section className="flex flex-col gap-2 border border-line bg-surface p-5">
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
        </div>
      )}

      {outcome?.kind === 'found' && (
        <section className="flex flex-col gap-4 border border-line bg-surface p-5">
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
                      <span className="ml-2 text-xs font-semibold tracking-wide text-best uppercase">
                        {t('compare.cheapest')}
                      </span>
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
                  <span className={`font-price text-xl font-semibold ${index === 0 ? 'text-best' : ''}`}>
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
