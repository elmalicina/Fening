// Ticket 17: one line of the receipt. Closed it shows what OCR read; ticking
// it opens the fields: the price, and which Product it is. For a line OCR read,
// the most likely Products are suggested (ticket 18), and a Product approved for
// the same name at this Store comes first (ticket 19).
import { useMemo } from 'react'
import type { Product } from '../lib/products'
import type { LineDraft, LineErrors, NewProductDraft } from '../lib/receiptForm'
import { fillNewProduct } from '../lib/receiptNewProduct'
import { suggestWithAlias, type PreparedProduct, type ReceiptAlias } from '../lib/receiptSuggestions'
import ProductPicker from './ProductPicker'
import { CategoryField, UnitField } from './SelectField'
import TextField from './TextField'

function ReceiptLineCard({
  line,
  title,
  products,
  storeId,
  aliases,
  onRetryProducts,
  coveredBy,
  errors = {},
  onChange,
  onRemove,
}: {
  line: LineDraft
  title: string
  products: PreparedProduct<Product>[] | 'loading' | 'failed' // for the suggestions
  storeId: string // the receipt's Store ('' = not chosen yet)
  aliases: ReceiptAlias[] // names approved before at this Store (ticket 19)
  onRetryProducts: () => void
  coveredBy: string | null // the Store's name if it already has an online price
  errors?: LineErrors
  onChange: (changes: Partial<LineDraft>) => void
  onRemove: () => void
}) {
  const changeNew = (changes: Partial<NewProductDraft>) =>
    onChange({ newProduct: { ...line.newProduct, ...changes } })
  // Only for an open line, and remembered, so typing a price does not rank again
  const { ticked, receiptName } = line
  const ranked = useMemo(() => {
    if (!ticked || !receiptName) return null // a line added by hand has no name to compare
    return typeof products === 'string' ? products : suggestWithAlias(receiptName, storeId, products, aliases)
  }, [ticked, receiptName, products, storeId, aliases])
  const suggestions = ranked === null || typeof ranked === 'string' ? ranked : ranked.products
  const fromAlias = ranked !== null && typeof ranked !== 'string' && ranked.fromAlias
  // "New product" starts with what the receipt says; a line added by hand has no name
  function changeKind(kind: LineDraft['kind']) {
    if (kind !== 'new' || !receiptName) return onChange({ kind })
    // not loaded: the brand is then filled in only when it is a known one
    const loaded = typeof products === 'string' ? [] : products
    const newProduct = fillNewProduct(line.newProduct, receiptName, loaded)
    onChange({ kind, newProduct, brandUnsure: line.brandUnsure || newProduct.brand !== line.newProduct.brand })
  }
  const asList = (problem?: string) => (problem ? [problem] : [])

  return (
    <li className={`border bg-surface ${line.ticked ? 'border-navy' : 'border-line'}`}>
      <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2">
        <input
          type="checkbox"
          checked={line.ticked}
          onChange={(e) => onChange({ ticked: e.target.checked })}
          className="size-5 shrink-0"
        />
        <span className="min-w-0 flex-1">
          <span className="block font-medium break-words">{title}</span>
          {line.nameUnsure && <span className="block text-sm text-warning">Name was hard to read</span>}
        </span>
        {!line.ticked && (
          <span className="shrink-0 text-right">
            <span className="block font-price font-semibold">{line.price ? `${line.price} KM` : 'No price'}</span>
            {line.priceUnsure && <span className="block text-sm text-warning">Check the price</span>}
          </span>
        )}
      </label>

      {line.ticked && (
        <div className="flex flex-col gap-4 border-t border-line p-4">
          <div>
            <TextField
              label="Price for one piece (KM)"
              inputMode="decimal" // phones show a number keyboard with a decimal mark
              placeholder="1,89"
              value={line.price}
              // once the User typed the price themselves, it is no longer unsure
              onChange={(e) => onChange({ price: e.target.value, priceUnsure: false })}
              errors={asList(errors.price)}
            />
            {line.priceUnsure && (
              <p className="mt-1.5 text-sm text-warning">Not sure about this price. Compare it with the receipt.</p>
            )}
          </div>

          <fieldset className="flex flex-wrap gap-x-6">
            <legend className="sr-only">Is this product in Fening?</legend>
            {(['existing', 'new'] as const).map((kind) => (
              <label key={kind} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name={`kind-${line.key}`}
                  checked={line.kind === kind}
                  onChange={() => changeKind(kind)}
                />
                {kind === 'existing' ? 'Already in Fening' : 'New product'}
              </label>
            ))}
          </fieldset>

          {line.kind === 'existing' ? (
            <ProductPicker
              picked={line.product}
              suggestions={suggestions}
              fromAlias={fromAlias}
              onRetrySuggestions={onRetryProducts}
              onPick={(product) => onChange({ product })}
              error={errors.product}
            />
          ) : (
            <>
              {receiptName && (
                <p role="status" className="text-sm text-muted">
                  Filled in from the receipt. Check every value.
                </p>
              )}
              <CategoryField
                value={line.newProduct.category}
                onChange={(category) => changeNew({ category })}
                error={errors.category}
              />
              <div>
                <TextField
                  label="Brand"
                  placeholder="Meggle"
                  value={line.newProduct.brand}
                  // once the User typed the brand themselves, it is no longer unsure
                  onChange={(e) =>
                    onChange({ newProduct: { ...line.newProduct, brand: e.target.value }, brandUnsure: false })
                  }
                  errors={asList(errors.brand)}
                />
                {line.brandUnsure && (
                  <p className="mt-1.5 text-sm text-warning">
                    This brand was filled in automatically and may be wrong. Please check it.
                  </p>
                )}
              </div>
              <TextField
                label="Product name"
                placeholder="Trajno mlijeko 2,8%"
                value={line.newProduct.name}
                onChange={(e) => changeNew({ name: e.target.value })}
                errors={asList(errors.name)}
              />
              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label="Package size"
                  inputMode="decimal"
                  placeholder="0,5"
                  value={line.newProduct.size}
                  onChange={(e) => changeNew({ size: e.target.value })}
                  errors={asList(errors.size)}
                />
                <UnitField
                  value={line.newProduct.unit}
                  onChange={(unit) => changeNew({ unit })}
                  error={errors.unit}
                />
              </div>
              <TextField
                label="Barcode (optional)"
                inputMode="numeric"
                placeholder="The number under the stripes on the package"
                value={line.newProduct.barcode}
                onChange={(e) => changeNew({ barcode: e.target.value })}
                errors={asList(errors.barcode)}
              />
            </>
          )}

          {coveredBy && (
            <p role="status" className="border border-line bg-page p-3 text-sm">
              <strong>Already covered by online price.</strong> {coveredBy} has an online price for this product, so
              this line will not be sent.
            </p>
          )}

          <button
            type="button"
            onClick={onRemove}
            className="min-h-11 self-start text-sm font-semibold text-danger hover:underline"
          >
            Remove this line
          </button>
        </div>
      )}
    </li>
  )
}

export default ReceiptLineCard
