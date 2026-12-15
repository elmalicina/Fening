// The Guest list page (/list): the Products chosen in search, with
// quantities. No prices are shown here on purpose: Products are chosen
// first, and prices are compared later for the whole list.
import { Link } from 'react-router'
import { buttonClass } from '../lib/buttonClass'
import { MAX_QUANTITY } from '../lib/guestList'
import { useGuestList } from '../lib/useGuestList'

// The look of the square − and + buttons (44px, easy to tap)
const stepButton =
  'flex size-11 items-center justify-center rounded-lg border border-line-strong bg-surface text-lg transition-colors hover:bg-page disabled:cursor-not-allowed disabled:opacity-40'

function GuestList() {
  const { items, changeQuantity, remove } = useGuestList()

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">My shopping list</h1>
        <p className="mt-1 text-sm text-muted">Saved in this browser only.</p>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-xl border border-line bg-surface p-6">
          <p role="status">Your list is empty. Add products from search.</p>
          <Link to="/search" className={buttonClass('primary')}>
            Search products
          </Link>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {items.map((item) => (
              // phone: name above the buttons; wider screens: side by side
              <li
                key={item.productId}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-muted">
                    {[item.brand, item.sizeLabel, item.variant].filter(Boolean).join(' · ')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => changeQuantity(item.productId, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                    aria-label={`Less ${item.name}`}
                    className={stepButton}
                  >
                    −
                  </button>
                  <span aria-label="Quantity" className="w-8 text-center font-price font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeQuantity(item.productId, item.quantity + 1)}
                    disabled={item.quantity >= MAX_QUANTITY}
                    aria-label={`More ${item.name}`}
                    className={stepButton}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.productId)}
                    className="ml-auto min-h-11 px-2 text-sm font-semibold text-danger hover:underline sm:ml-4"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3">
            <Link to="/compare" className={buttonClass('primary')}>
              Compare stores
            </Link>
            <Link to="/search" className={buttonClass('secondary')}>
              Add more products
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

export default GuestList
