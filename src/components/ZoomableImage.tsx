// A small product picture that opens large in a window when clicked, so an
// Admin can read the package. Click anywhere, press Esc or "Close" to shut it.
// It uses the browser's own <dialog> element (like SignInPrompt does).
import { useRef } from 'react'
import ProductImage from './ProductImage'
import { useT } from '../lib/language'

function ZoomableImage({ url, name, size = 'sm' }: { url: string | null; name: string; size?: 'sm' | 'lg' }) {
  const { t } = useT()
  const dialogRef = useRef<HTMLDialogElement>(null)

  // No picture: nothing to enlarge
  if (!url) return <ProductImage url={null} size={size} />

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label={t('zoom.enlarge', { name })}
        className={size === 'lg' ? 'block w-full cursor-zoom-in' : 'shrink-0 cursor-zoom-in'}
      >
        <ProductImage url={url} size={size} />
      </button>
      <dialog
        ref={dialogRef}
        aria-label={t('zoom.picture', { name })}
        onClick={() => dialogRef.current?.close()} // a click anywhere closes it
        className="m-auto w-[calc(100%-2rem)] max-w-2xl border-2 border-navy bg-surface p-4 text-navy backdrop:bg-navy/50 dark:backdrop:bg-black/60"
      >
        <img
          src={url}
          alt={name}
          referrerPolicy="no-referrer"
          className="max-h-[75vh] w-full bg-photo object-contain p-2 mix-blend-multiply"
        />
        <p className="mt-3 text-center font-semibold break-words">{name}</p>
        <button type="button" className="mt-2 min-h-11 w-full font-semibold text-muted hover:text-navy">
          {t('common.close')}
        </button>
      </dialog>
    </>
  )
}

export default ZoomableImage
