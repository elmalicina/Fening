import { useMemo } from 'react'
import { useT } from '../lib/language'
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
  products: PreparedProduct<Product>[] | 'loading' | 'failed'
  storeId: string
  aliases: ReceiptAlias[]
  onRetryProducts: () => void
  coveredBy: string | null
  errors?: LineErrors
  onChange: (changes: Partial<LineDraft>) => void
  onRemove: () => void
}) {
  const { t } = useT()
  const changeNew = (changes: Partial<NewProductDraft>) =>
    onChange({ newProduct: { ...line.newProduct, ...changes } })
  const { ticked, receiptName } = line
  const ranked = useMemo(() => {
    if (!ticked || !receiptName) return null
    return typeof products === 'string' ? products : suggestWithAlias(receiptName, storeId, products, aliases)
  }, [ticked, receiptName, products, storeId, aliases])
  const suggestions = ranked === null || typeof ranked === 'string' ? ranked : ranked.products
  const fromAlias = ranked !== null && typeof ranked !== 'string' && ranked.fromAlias
  function changeKind(kind: LineDraft['kind']) {
    if (kind !== 'new' || !receiptName) return onChange({ kind })
    const loaded = typeof products === 'string' ? [] : products
    const newProduct = fillNewProduct(line.newProduct, receiptName, loaded)
    onChange({ kind, newProduct, brandUnsure: line.brandUnsure || newProduct.brand !== line.newProduct.brand })
  }
  const asList = (problem?: string) => (problem ? [problem] : [])

  return (
    <li className={`border bg-surface ${line.ticked ? 'border-navy' : 'border-line'}`}>
      <label className="flex min-h-14 cursor-pointer items-center gap-3 p-5">
        <input
          type="checkbox"
          checked={line.ticked}
          onChange={(e) => onChange({ ticked: e.target.checked })}
          className="size-5 shrink-0"
        />
        <span className="min-w-0 flex-1">
          <span className="block font-medium break-words">{title}</span>
          {line.nameUnsure && <span className="block text-sm text-warning">{t('line.hardToRead')}</span>}
        </span>
        {!line.ticked && (
          <span className="shrink-0 text-right">
            <span className="block font-price font-semibold">{line.price ? `${line.price} KM` : t('line.noPrice')}</span>
            {line.priceUnsure && <span className="block text-sm text-warning">{t('line.checkPrice')}</span>}
          </span>
        )}
      </label>

      {line.ticked && (
        <div className="flex flex-col gap-4 border-t border-line p-5">
          <div>
            <TextField
              label={t('line.price')}
              inputMode="decimal"
              placeholder="1,89"
              value={line.price}
              onChange={(e) => onChange({ price: e.target.value, priceUnsure: false })}
              errors={asList(errors.price)}
            />
            {line.priceUnsure && (
              <p className="mt-1.5 text-sm text-warning">{t('line.priceUnsure')}</p>
            )}
          </div>

          <fieldset className="flex flex-wrap gap-x-6">
            <legend className="sr-only">{t('line.inFening')}</legend>
            {(['existing', 'new'] as const).map((kind) => (
              <label key={kind} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name={`kind-${line.key}`}
                  checked={line.kind === kind}
                  onChange={() => changeKind(kind)}
                />
                {kind === 'existing' ? t('line.existing') : t('line.new')}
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
                  {t('line.filled')}
                </p>
              )}
              <CategoryField
                value={line.newProduct.category}
                onChange={(category) => changeNew({ category })}
                error={errors.category}
              />
              <div>
                <TextField
                  label={t('field.brand')}
                  placeholder="Meggle"
                  value={line.newProduct.brand}
                  onChange={(e) =>
                    onChange({ newProduct: { ...line.newProduct, brand: e.target.value }, brandUnsure: false })
                  }
                  errors={asList(errors.brand)}
                />
                {line.brandUnsure && (
                  <p className="mt-1.5 text-sm text-warning">
                    {t('line.brandUnsure')}
                  </p>
                )}
              </div>
              <TextField
                label={t('field.productName')}
                placeholder="Trajno mlijeko 2,8%"
                value={line.newProduct.name}
                onChange={(e) => changeNew({ name: e.target.value })}
                errors={asList(errors.name)}
              />
              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label={t('field.packageSize')}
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
                label={t('field.barcodeOptional')}
                inputMode="numeric"
                placeholder={t('field.barcodePlaceholder')}
                value={line.newProduct.barcode}
                onChange={(e) => changeNew({ barcode: e.target.value })}
                errors={asList(errors.barcode)}
              />
            </>
          )}

          {coveredBy && (
            <p role="status" className="border border-line bg-page p-3 text-sm">
              <strong>{t('line.coveredStrong')}</strong> {t('line.coveredRest', { store: coveredBy })}
            </p>
          )}

          <button
            type="button"
            onClick={onRemove}
            className="min-h-11 self-start text-sm font-semibold text-danger hover:underline"
          >
            {t('line.remove')}
          </button>
        </div>
      )}
    </li>
  )
}

export default ReceiptLineCard
