// The Guest list page (/list): the Products chosen in search, with
// quantities. No prices are shown here on purpose: Products are chosen
// first, and prices are compared later for the whole list.
import { Link } from 'react-router'
import { MAX_QUANTITY } from '../lib/guestList'
import { useGuestList } from '../lib/useGuestList'

function GuestList() {
  const { items, changeQuantity, remove } = useGuestList()

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-sm text-emerald-700">
        ← Home
      </Link>
      <h1 className="text-2xl font-bold">My shopping list</h1>
      <p className="text-sm text-gray-500">Saved in this browser only.</p>

      {items.length === 0 ? (
        <p role="status">
          Your list is empty.{' '}
          <Link to="/search" className="text-emerald-700 underline">
            Search for products
          </Link>{' '}
          to add some.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {items.map((item) => (
              <li key={item.productId} className="flex flex-col gap-2 px-3 py-2">
                <div className="min-w-0">
                  <p>{item.name}</p>
                  <p className="text-sm text-gray-500">
                    {[item.brand, item.sizeLabel].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-sm text-gray-500">{item.variant}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => changeQuantity(item.productId, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                    aria-label={`Less ${item.name}`}
                    className="size-9 rounded-lg border border-gray-300 disabled:opacity-40"
                  >
                    −
                  </button>
                  <span aria-label="Quantity" className="w-8 text-center">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeQuantity(item.productId, item.quantity + 1)}
                    disabled={item.quantity >= MAX_QUANTITY}
                    aria-label={`More ${item.name}`}
                    className="size-9 rounded-lg border border-gray-300 disabled:opacity-40"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.productId)}
                    className="ml-auto text-sm text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <Link to="/search" className="text-emerald-700 underline">
            Add more products
          </Link>
        </>
      )}
    </div>
  )
}

export default GuestList
