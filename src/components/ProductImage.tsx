// A product picture on a pale panel. The picture stays on the store's website,
// we only keep its address. An empty panel is shown if there is none or it
// fails to load.
//
// size="sm" (default): the small square used in lists and search rows.
// size="lg": a picture across the top of a product card, 96px tall.
import { useState } from 'react'

type ProductImageSize = 'sm' | 'lg'

const sizes: Record<ProductImageSize, string> = {
  sm: 'size-14 shrink-0 p-1',
  lg: 'h-24 w-full p-2',
}

function ProductImage({ url, size = 'sm' }: { url: string | null; size?: ProductImageSize }) {
  const [failed, setFailed] = useState(false)
  const panel = `${sizes[size]} bg-photo`

  if (!url || failed) {
    return <div aria-hidden="true" className={panel} />
  }

  return (
    <div className={panel}>
      <img
        src={url}
        alt="" // the product name is written next to it
        loading="lazy" // only load pictures that are about to be seen
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        // mix-blend-multiply lets the white background of store photos
        // melt into the pale panel instead of showing as a white box
        className="size-full object-contain mix-blend-multiply"
      />
    </div>
  )
}

export default ProductImage
