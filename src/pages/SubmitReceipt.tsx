// Send prices from a receipt (ticket 17): /submit/receipt
// One photo, one Store and one date, and many lines. OCR can fill in the form
// (in the browser, the photo is not sent anywhere for it), but the User checks
// everything and ticks the lines to send. Nothing leaves the device before
// "Send". An Admin checks every line before anyone else sees it.
// The unsent receipt is kept in receiptDraft.ts, so it is still there after
// visiting another page of Fening.
import { useEffect, useRef, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import ReceiptLineCard from '../components/ReceiptLineCard'
import TextField from '../components/TextField'
import { buttonClass } from '../lib/buttonClass'
import type { Store } from '../lib/compare'
import { loadStores, localDate } from '../lib/prices'
import { loadAllProducts, type Product } from '../lib/products'
import { changeDraft, changeForm, clearDraft, getDraft, setDraftPhoto, useReceiptDraft } from '../lib/receiptDraft'
import {
  addReadReceipt,
  emptyLine,
  isCovered,
  linesToSend,
  MAX_RECEIPT_LINES,
  toReceiptItem,
  validateLines,
  withoutUnusedOcrLines,
  type LineDraft,
  type LineErrors,
} from '../lib/receiptForm'
import { readPhotoText, type OcrStep } from '../lib/receiptOcr'
import { shrinkPhoto } from '../lib/receiptPhoto'
import { readReceipt } from '../lib/receiptReader'
import { prepareProducts, type PreparedProduct, type ReceiptAlias } from '../lib/receiptSuggestions'
import { loadReceiptAliases, submitReceipt } from '../lib/submissions'
import { useSession } from '../lib/useSession'
import { validateSeenOn } from '../lib/validation'

type Errors = { photo?: string; store?: string; date?: string; noLines?: string; lines: Record<number, LineErrors> }

const NO_ERRORS: Errors = { lines: {} }

// The same empty list every time, so the suggestions are not ranked again for nothing
const NO_ALIASES: ReceiptAlias[] = []

function SubmitReceipt() {
  const userId = useSession()?.user.id
  const today = localDate(new Date())

  const [stores, setStores] = useState<Store[] | null>(null) // null = still loading
  const [loadFailed, setLoadFailed] = useState(false)
  // For the suggestions. The search works without them.
  const [products, setProducts] = useState<PreparedProduct<Product>[] | 'loading' | 'failed'>('loading')
  // Receipt names approved before at the chosen Store (ticket 19), with the
  // Store they belong to, so a list for another Store is never used
  const [aliases, setAliases] = useState<{ storeId: string; list: ReceiptAlias[] } | null>(null)

  // What the User is working on; it survives leaving this page
  const { photo, form, readResult, sending, sendError, sentCount } = useReceiptDraft()

  // Only for this visit to the page
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [reading, setReading] = useState<OcrStep | null>(null) // null = not reading
  const [errors, setErrors] = useState<Errors>(NO_ERRORS)
  const stopReading = useRef<AbortController | null>(null) // stops the OCR that is running now

  useEffect(() => {
    let cancelled = false // ignore the answer if we left the page meanwhile
    loadStores().then(
      (loaded) => {
        if (!cancelled) setStores(loaded)
      },
      () => {
        if (!cancelled) setLoadFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  // All Products are loaded once, and only when OCR found a line to suggest for.
  // If it fails, the lines offer "Try again", which sets it back to 'loading'.
  const hasOcrLines = form.lines.some((line) => line.receiptName !== null)
  useEffect(() => {
    if (!hasOcrLines || products !== 'loading') return
    let cancelled = false
    loadAllProducts().then(
      (loaded) => {
        if (!cancelled) setProducts(prepareProducts(loaded))
      },
      (error) => {
        console.error('Loading the products for the suggestions failed:', error)
        if (!cancelled) setProducts('failed')
      },
    )
    return () => {
      cancelled = true
    }
  }, [hasOcrLines, products])

  // Ticket 19: the receipt names approved before at this Store, loaded when
  // there are lines OCR read and the Store is chosen. Without them the
  // suggestions still work, so a failure only leaves them out.
  const aliasStore = hasOcrLines ? form.storeId : ''
  useEffect(() => {
    if (!aliasStore) return
    let cancelled = false
    loadReceiptAliases(aliasStore).then(
      (list) => {
        if (!cancelled) setAliases({ storeId: aliasStore, list })
      },
      (error) => {
        console.error('Loading the remembered receipt names failed:', error)
        if (!cancelled) setAliases({ storeId: aliasStore, list: [] })
      },
    )
    return () => {
      cancelled = true
    }
  }, [aliasStore])
  const storeAliases = aliases?.storeId === form.storeId ? aliases.list : NO_ALIASES

  // Leaving the page: stop the OCR, and do not show old messages again later
  useEffect(
    () => () => {
      stopReading.current?.abort()
      changeDraft({ sentCount: 0, sendError: null })
    },
    [],
  )

  // After sending, the thank-you message is at the top
  useEffect(() => {
    if (sentCount > 0) window.scrollTo({ top: 0 })
  }, [sentCount])

  function startOver() {
    if (!window.confirm('Remove the photo and all lines, and start over?')) return
    stopReading.current?.abort()
    setErrors(NO_ERRORS)
    setPhotoError(null)
    clearDraft()
  }

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same file can be chosen again
    if (!file) return
    stopReading.current?.abort()
    setPhotoError(null)
    changeDraft({ readResult: null, sentCount: 0 })
    try {
      setDraftPhoto(await shrinkPhoto(file))
      setErrors((old) => ({ ...old, photo: undefined }))
      // lines OCR found on the previous photo do not belong to this one
      changeForm((old) => ({ ...old, lines: withoutUnusedOcrLines(old.lines) }))
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'This photo could not be used.')
    }
  }

  async function read() {
    if (!photo) return
    const controller = new AbortController()
    stopReading.current = controller
    setReading('loading')
    changeDraft({ readResult: null })
    try {
      const rows = await readPhotoText(photo.file, setReading, controller.signal)
      const receipt = readReceipt(rows)
      // "old" is the form as it is now, with everything typed while reading
      changeForm((old) => addReadReceipt(old, receipt))
      changeDraft({
        readResult:
          receipt.lines.length === 0
            ? 'No products could be read. Add the lines by hand below, or try a sharper photo.'
            : `Found ${receipt.lines.length} ${receipt.lines.length === 1 ? 'line' : 'lines'}. Tick the ones you want to send and check every value.`,
      })
    } catch {
      // Stopped on purpose: nothing to explain
      if (!controller.signal.aborted)
        changeDraft({ readResult: 'The receipt could not be read. Try again, or add the lines by hand below.' })
    } finally {
      // a newer reading may have started meanwhile: leave its message alone
      if (stopReading.current === controller) setReading(null)
    }
  }

  function changeLine(key: number, changes: Partial<LineDraft>) {
    changeForm((old) => ({
      ...old,
      lines: old.lines.map((line) => (line.key === key ? { ...line, ...changes } : line)),
    }))
  }

  const chosen = linesToSend(form.lines, form.storeId)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId) return

    // Check everything first, and show every problem at once
    const found: Errors = {
      photo: photo ? undefined : 'Choose a photo of the receipt.',
      store: form.storeId ? undefined : 'Choose a store.',
      date: validateSeenOn(form.date, today) ?? undefined,
      noLines:
        chosen.length === 0
          ? 'Tick or add at least one line to send.'
          : chosen.length > MAX_RECEIPT_LINES
            ? `Send at most ${MAX_RECEIPT_LINES} lines at once.`
            : undefined,
      lines: validateLines(chosen),
    }
    setErrors(found)
    if (!photo || found.store || found.date || found.noLines || Object.keys(found.lines).length > 0) {
      changeDraft({ sendError: 'Something is missing or not right. Check the messages in red above.' })
      return
    }

    stopReading.current?.abort()
    // sending disables the button, so a double click sends only one. It is part
    // of the draft, so leaving the page and coming back cannot send it twice.
    changeDraft({ sending: true, sendError: null })
    try {
      await submitReceipt({
        userId,
        photo: photo.file,
        storeId: form.storeId,
        date: form.date,
        items: chosen.map(toReceiptItem),
      })
      // The User logged out meanwhile: the draft was already cleared
      if (!getDraft().sending) return
      clearDraft()
      changeDraft({ sentCount: chosen.length })
    } catch {
      if (!getDraft().sending) return
      changeDraft({
        sending: false,
        sendError:
          'Couldn’t send the receipt. Check your connection and try again. If it keeps failing, the store may have an online price for one of the products now.',
      })
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <Link to="/submissions" className="text-sm font-semibold text-blue hover:underline">
          ← My submissions
        </Link>
        <h1 className="mt-2 text-2xl sm:text-3xl">Send prices from a receipt</h1>
        <p className="mt-1 text-sm text-muted">
          One photo, many prices. An admin checks every line before it is shown to anyone, and the photo is deleted
          after that.
        </p>
      </div>

      {sentCount > 0 && (
        <div role="status" className="flex flex-col items-start gap-2 border border-line bg-surface p-4">
          <p className="font-semibold">
            Thank you! {sentCount} {sentCount === 1 ? 'price was' : 'prices were'} sent and{' '}
            {sentCount === 1 ? 'waits' : 'wait'} for an admin.
          </p>
          <Link to="/submissions" className="text-sm font-semibold text-blue hover:underline">
            See my submissions ›
          </Link>
        </div>
      )}

      {loadFailed ? (
        <p role="alert" className="text-danger">
          Couldn’t load the stores. Try again later.
        </p>
      ) : !stores ? (
        <p role="status" className="text-muted">
          Loading…
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
          <section className="flex flex-col items-start gap-3">
            <h2 className="text-xl">1. Photo</h2>
            <p className="border border-line bg-surface p-3 text-sm">
              <strong>Cover card numbers</strong> and anything else private on the receipt before you take the photo.
            </p>
            {photo && (
              <img
                src={photo.url}
                alt="Your receipt"
                className="max-h-96 max-w-full self-center border border-line object-contain"
              />
            )}
            {/* the labels look like buttons; the real file inputs are hidden in them */}
            <div className="flex flex-wrap gap-3">
              {/* Only on phones and tablets (pointer-coarse = used with a finger):
                  capture opens the camera there, but a computer ignores it. */}
              <div className="hidden pointer-coarse:block">
                <label
                  className={`${buttonClass(photo ? 'secondary' : 'primary')} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2`}
                >
                  {photo ? 'Take another photo' : 'Take a photo'}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment" // the camera on the back
                    onChange={choosePhoto}
                    className="sr-only"
                  />
                </label>
              </div>
              <label
                className={`${buttonClass(photo ? 'secondary' : 'primary')} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2`}
              >
                {photo ? 'Choose another photo' : 'Choose a photo'}
                <input type="file" accept="image/*" onChange={choosePhoto} className="sr-only" />
              </label>
            </div>
            {(photoError ?? errors.photo) && (
              <p role="alert" className="text-sm text-danger">
                {photoError ?? errors.photo}
              </p>
            )}

            {photo && !reading && (
              <>
                <Button type="button" onClick={read}>
                  Read receipt
                </Button>
                <p className="text-sm text-muted">
                  Fills in the form for you. The first time, this downloads up to 46 MB. Reading can take up to 2
                  minutes on a phone. The photo stays on your device until you send it.
                </p>
              </>
            )}
            <div role="status">
              {reading && (
                <p>
                  {reading === 'loading' ? 'Getting the reader ready…' : 'Reading the receipt…'} This can take up to 2
                  minutes on a phone. You can keep typing below.
                </p>
              )}
              {readResult && <p className="font-medium">{readResult}</p>}
            </div>
            {reading && (
              <Button type="button" variant="secondary" onClick={() => stopReading.current?.abort()}>
                Stop reading
              </Button>
            )}
          </section>

          <section className="flex flex-col gap-5">
            <h2 className="text-xl">2. Store and date</h2>
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="mb-1.5 font-medium">Store</legend>
              {stores.map((store) => (
                <label
                  key={store.id}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 border bg-surface px-3 ${
                    form.storeId === store.id ? 'border-navy' : 'border-line'
                  }`}
                >
                  <input
                    type="radio"
                    name="store"
                    value={store.id}
                    checked={form.storeId === store.id}
                    onChange={() => changeForm((old) => ({ ...old, storeId: store.id }))}
                  />
                  <span className="font-medium">{store.name}</span>
                </label>
              ))}
              {errors.store && (
                <span role="alert" className="col-span-2 text-sm text-danger">
                  {errors.store}
                </span>
              )}
            </fieldset>
            <TextField
              label="Date on the receipt"
              type="date"
              max={today} // the date picker offers no days in the future
              value={form.date}
              onChange={(e) => {
                const date = e.target.value
                changeForm((old) => ({ ...old, date }))
              }}
              errors={errors.date ? [errors.date] : []}
            />
          </section>

          <section className="flex flex-col items-start gap-3">
            <h2 className="text-xl">3. Products</h2>
            <p className="text-sm text-muted">Tick the lines you want to send. The others are ignored.</p>
            {form.lines.length > 0 && (
              <ul className="flex w-full flex-col gap-2">
                {form.lines.map((line, i) => (
                  <ReceiptLineCard
                    key={line.key}
                    line={line}
                    title={line.receiptName ?? `Line ${i + 1}`}
                    products={products}
                    storeId={form.storeId}
                    aliases={storeAliases}
                    onRetryProducts={() => setProducts('loading')}
                    coveredBy={
                      isCovered(line, form.storeId)
                        ? (stores.find((store) => store.id === form.storeId)?.name ?? 'This store')
                        : null
                    }
                    errors={line.ticked ? errors.lines[line.key] : undefined}
                    onChange={(changes) => changeLine(line.key, changes)}
                    onRemove={() =>
                      changeForm((old) => ({ ...old, lines: old.lines.filter((other) => other.key !== line.key) }))
                    }
                  />
                ))}
              </ul>
            )}
            <Button
              type="button"
              variant="secondary"
              onClick={() => changeForm((old) => ({ ...old, lines: [...old.lines, emptyLine()] }))}
            >
              Add a line
            </Button>
            {errors.noLines && (
              <p role="alert" className="text-sm text-danger">
                {errors.noLines}
              </p>
            )}
          </section>

          {sendError && (
            <p role="alert" className="text-danger">
              {sendError}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={sending}>
              {sending
                ? 'Sending…'
                : chosen.length === 0
                  ? 'Send'
                  : `Send ${chosen.length} ${chosen.length === 1 ? 'price' : 'prices'}`}
            </Button>
            {(photo || form.lines.length > 0) && (
              <Button type="button" variant="secondary" onClick={startOver} disabled={sending}>
                Start over
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}

export default SubmitReceipt
