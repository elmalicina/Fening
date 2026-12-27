import { useEffect, useRef, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button'
import ReceiptLineCard from '../components/ReceiptLineCard'
import Mascot from '../components/Mascot'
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
import { useT } from '../lib/language'

type Errors = { photo?: string; store?: string; date?: string; noLines?: string; lines: Record<number, LineErrors> }

const NO_ERRORS: Errors = { lines: {} }

const NO_ALIASES: ReceiptAlias[] = []

function SubmitReceipt() {
  const userId = useSession()?.user.id
  const today = localDate(new Date())
  const { language, t, tCount } = useT()

  const [stores, setStores] = useState<Store[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [products, setProducts] = useState<PreparedProduct<Product>[] | 'loading' | 'failed'>('loading')
  const [aliases, setAliases] = useState<{ storeId: string; list: ReceiptAlias[] } | null>(null)

  const { photo, form, readResult, sending, sendError, sentCount } = useReceiptDraft()

  const [photoError, setPhotoError] = useState<string | null>(null)
  const [reading, setReading] = useState<OcrStep | null>(null)
  const [errors, setErrors] = useState<Errors>(NO_ERRORS)
  const stopReading = useRef<AbortController | null>(null)

  useEffect(() => {
    let cancelled = false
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

  useEffect(
    () => () => {
      stopReading.current?.abort()
      changeDraft({ sentCount: 0, sendError: null })
    },
    [],
  )

  useEffect(() => {
    if (sentCount > 0) window.scrollTo({ top: 0 })
  }, [sentCount])

  function startOver() {
    if (!window.confirm(t('receipt.confirmStartOver'))) return
    stopReading.current?.abort()
    setErrors(NO_ERRORS)
    setPhotoError(null)
    clearDraft()
  }

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    stopReading.current?.abort()
    setPhotoError(null)
    changeDraft({ readResult: null, sentCount: 0 })
    try {
      setDraftPhoto(await shrinkPhoto(file, language))
      setErrors((old) => ({ ...old, photo: undefined }))
      changeForm((old) => ({ ...old, lines: withoutUnusedOcrLines(old.lines) }))
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : t('photo.unusable'))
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
      changeForm((old) => addReadReceipt(old, receipt))
      changeDraft({
        readResult:
          receipt.lines.length === 0
            ? t('receipt.noneRead')
            : tCount('receipt.found', receipt.lines.length),
      })
    } catch {
      if (!controller.signal.aborted)
        changeDraft({ readResult: t('receipt.readFailed') })
    } finally {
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

    const found: Errors = {
      photo: photo ? undefined : t('receipt.choosePhoto'),
      store: form.storeId ? undefined : t('submit.chooseStore'),
      date: validateSeenOn(form.date, today, language) ?? undefined,
      noLines:
        chosen.length === 0
          ? t('receipt.noLines')
          : chosen.length > MAX_RECEIPT_LINES
            ? t('receipt.tooMany', { max: MAX_RECEIPT_LINES })
            : undefined,
      lines: validateLines(chosen, language),
    }
    setErrors(found)
    if (!photo || found.store || found.date || found.noLines || Object.keys(found.lines).length > 0) {
      changeDraft({ sendError: t('receipt.checkRed') })
      return
    }

    stopReading.current?.abort()
    changeDraft({ sending: true, sendError: null })
    try {
      await submitReceipt({
        userId,
        photo: photo.file,
        storeId: form.storeId,
        date: form.date,
        items: chosen.map(toReceiptItem),
      })
      if (!getDraft().sending) return
      clearDraft()
      changeDraft({ sentCount: chosen.length })
    } catch {
      if (!getDraft().sending) return
      changeDraft({
        sending: false,
        sendError: t('receipt.sendFailed'),
      })
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <Link to="/submissions" className="text-sm font-semibold text-blue hover:underline">
          {t('receipt.back')}
        </Link>
        <h1 className="mt-2 text-2xl sm:text-3xl">{t('mySubmissions.fromReceipt')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('receipt.intro')}
        </p>
      </div>

      {sentCount > 0 && (
        <div>
          <Mascot pose="success" className="ml-6 h-28" />
          <div role="status" className="flex flex-col items-start gap-2 border border-line bg-surface p-5">
            <p className="font-semibold">
              {tCount('receipt.sent', sentCount)}
            </p>
            <Link to="/submissions" className="text-sm font-semibold text-blue hover:underline">
              {t('submit.seeMine')}
            </Link>
          </div>
        </div>
      )}

      {loadFailed ? (
        <p role="alert" className="text-danger">
          {t('newProduct.storesFailed')}
        </p>
      ) : !stores ? (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
          <section className="flex flex-col items-start gap-3">
            <h2 className="text-xl">{t('receipt.step1')}</h2>
            <p className="border border-line bg-surface p-5 text-sm">
              <strong>{t('receipt.coverStrong')}</strong>
              {t('receipt.coverRest')}
            </p>
            {photo && (
              <img
                src={photo.url}
                alt={t('receipt.yourReceipt')}
                className="max-h-96 max-w-full self-center border border-line object-contain"
              />
            )}
            <div className="flex flex-wrap gap-3">
              <div className="hidden pointer-coarse:block">
                <label
                  className={`${buttonClass(photo ? 'secondary' : 'primary')} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2`}
                >
                  {photo ? t('receipt.takeAnother') : t('receipt.take')}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={choosePhoto}
                    className="sr-only"
                  />
                </label>
              </div>
              <label
                className={`${buttonClass(photo ? 'secondary' : 'primary')} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2`}
              >
                {photo ? t('receipt.chooseAnother') : t('receipt.choose')}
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
                  {t('receipt.read')}
                </Button>
                <p className="text-sm text-muted">
                  {t('receipt.readInfo')}
                </p>
              </>
            )}
            <div role="status">
              {reading && (
                <p>
                  {reading === 'loading' ? t('receipt.preparing') : t('receipt.reading')} {t('receipt.readingInfo')}
                </p>
              )}
              {readResult && <p className="font-medium">{readResult}</p>}
            </div>
            {reading && (
              <Button type="button" variant="secondary" onClick={() => stopReading.current?.abort()}>
                {t('receipt.stop')}
              </Button>
            )}
          </section>

          <section className="flex flex-col gap-5">
            <h2 className="text-xl">{t('receipt.step2')}</h2>
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="mb-1.5 font-medium">{t('submit.store')}</legend>
              {stores.map((store) => (
                <label
                  key={store.id}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 border bg-surface px-4 ${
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
              label={t('receipt.date')}
              type="date"
              max={today}
              value={form.date}
              onChange={(e) => {
                const date = e.target.value
                changeForm((old) => ({ ...old, date }))
              }}
              errors={errors.date ? [errors.date] : []}
            />
          </section>

          <section className="flex flex-col items-start gap-3">
            <h2 className="text-xl">{t('receipt.step3')}</h2>
            <p className="text-sm text-muted">{t('receipt.tickInfo')}</p>
            {form.lines.length > 0 && (
              <ul className="flex w-full flex-col gap-2">
                {form.lines.map((line, i) => (
                  <ReceiptLineCard
                    key={line.key}
                    line={line}
                    title={line.receiptName ?? t('receipt.line', { number: i + 1 })}
                    products={products}
                    storeId={form.storeId}
                    aliases={storeAliases}
                    onRetryProducts={() => setProducts('loading')}
                    coveredBy={
                      isCovered(line, form.storeId)
                        ? (stores.find((store) => store.id === form.storeId)?.name ?? t('receipt.thisStore'))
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
              {t('receipt.addLine')}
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
                ? t('forgot.sending')
                : chosen.length === 0
                  ? t('receipt.send')
                  : tCount('receipt.sendPrices', chosen.length)}
            </Button>
            {(photo || form.lines.length > 0) && (
              <Button type="button" variant="secondary" onClick={startOver} disabled={sending}>
                {t('receipt.startOver')}
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}

export default SubmitReceipt
