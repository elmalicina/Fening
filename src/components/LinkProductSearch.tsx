// Ticket 15 follow-up: the Admin card for a new Product lists a few likely
// Products. If the right one is not among them, the Admin searches for it here
// (the same search as the Search page) and links to it.
import { useState, type SubmitEvent } from 'react'
import { useT } from '../lib/language'
import type { CandidateProduct } from '../lib/likelyProducts'
import { moreLinkCandidates } from '../lib/moreLinkCandidates'
import { searchProducts } from '../lib/products'
import Button from './Button'

const MAX_SHOWN = 8 // more than this is a long list inside one card: ask for a more exact search

type Found = { text: string; products: CandidateProduct[]; hasMore: boolean; failed: boolean }

function LinkProductSearch({
  alreadyShown,
  submittedBarcode,
  busy,
  onLink,
}: {
  alreadyShown: CandidateProduct[] // the suggestions above: not listed again
  submittedBarcode: string | null
  busy: boolean // the card is saving a decision
  onLink: (product: CandidateProduct) => void
}) {
  const { t } = useT()
  const [found, setFound] = useState<Found | null>(null)
  const [searching, setSearching] = useState(false)

  async function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('search')).trim()
    if (!text || searching) return
    setSearching(true)
    try {
      const results = moreLinkCandidates(await searchProducts(text), alreadyShown, MAX_SHOWN)
      setFound({ text, ...results, failed: false })
    } catch {
      setFound({ text, products: [], hasMore: false, failed: true })
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={handleSearch} role="search" className="flex gap-2">
        <input
          type="search"
          name="search"
          aria-label={t('admin.searchOther')}
          placeholder={t('admin.searchOther')}
          className="min-h-11 min-w-0 flex-1 border border-line-strong bg-surface px-3 text-sm placeholder:text-muted"
        />
        <Button type="submit" variant="secondary" disabled={searching} className="px-3 text-sm">
          {searching ? t('barcodes.searching') : t('search.submit')}
        </Button>
      </form>

      {found?.failed && (
        <p role="alert" className="text-sm text-danger">
          {t('admin.searchOtherFailed')}
        </p>
      )}
      {found && !found.failed && found.products.length === 0 && (
        <p role="status" className="text-sm text-muted">
          {t('admin.searchOtherNone', { text: found.text })}
        </p>
      )}
      {found && found.products.length > 0 && (
        <>
          <ul className="divide-y divide-line border-t border-line text-sm">
            {found.products.map((candidate) => (
              <li key={candidate.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block font-medium break-words">{candidate.name}</span>
                  <span className="block text-xs text-muted">
                    {[candidate.brand, candidate.size_label].filter(Boolean).join(' · ')}
                    {submittedBarcode && candidate.barcode === submittedBarcode && (
                      <span className="ml-2 font-semibold text-blue">{t('admin.sameBarcode')}</span>
                    )}
                  </span>
                </span>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => onLink(candidate)}
                  disabled={busy}
                  className="px-3 text-sm"
                >
                  {t('admin.linkTo')}
                </Button>
              </li>
            ))}
          </ul>
          {found.hasMore && <p className="text-sm text-muted">{t('admin.searchOtherMore')}</p>}
        </>
      )}
    </div>
  )
}

export default LinkProductSearch
