// Ticket 17: the photo of a receipt in the Admin area. It is small at first;
// a click opens it large, so the Admin can compare every line with it.
// The photo is private, so it has no address to put in <img src>. It is
// downloaded with the Admin's login and shown from the browser's memory.
import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/language'
import { loadReceiptPhoto } from '../lib/submissions'

function ReceiptPhoto({ path }: { path: string | null }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { t } = useT()
  // url null = loading it failed
  const [loaded, setLoaded] = useState<{ path: string; url: string | null } | null>(null)

  useEffect(() => {
    if (!path) return
    let cancelled = false // ignore the answer if the receipt is gone meanwhile
    let url: string | null = null
    loadReceiptPhoto(path).then(
      (photo) => {
        if (cancelled) return
        url = URL.createObjectURL(photo)
        setLoaded({ path, url })
      },
      () => {
        if (!cancelled) setLoaded({ path, url: null })
      },
    )
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url) // frees the memory
    }
  }, [path])

  if (!path) return <p className="text-sm text-muted">{t('receiptPhoto.deleted')}</p>
  if (loaded?.path !== path)
    return (
      <p role="status" className="text-sm text-muted">
        {t('receiptPhoto.loading')}
      </p>
    )
  if (!loaded.url)
    return (
      <p role="alert" className="text-sm text-danger">
        {t('receiptPhoto.failed')}
      </p>
    )

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="flex cursor-zoom-in items-center gap-3 self-start text-left"
      >
        <img src={loaded.url} alt="" className="h-32 border border-line object-contain" />
        <span className="text-sm font-semibold text-blue">{t('receiptPhoto.open')}</span>
      </button>
      {/* the browser's own window: Esc closes it, like in ZoomableImage */}
      <dialog
        ref={dialogRef}
        aria-label={t('receiptPhoto.label')}
        className="m-auto w-[calc(100%-2rem)] max-w-3xl border-2 border-navy bg-surface p-4 text-navy backdrop:bg-navy/50 dark:backdrop:bg-black/60"
      >
        {/* full width and scrollable, so the small print stays readable */}
        <div className="max-h-[75vh] overflow-auto">
          <img src={loaded.url} alt={t('receiptPhoto.alt')} className="w-full" />
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="mt-2 min-h-11 w-full font-semibold text-muted hover:text-navy"
        >
          {t('common.close')}
        </button>
      </dialog>
    </>
  )
}

export default ReceiptPhoto
