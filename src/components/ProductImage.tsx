// A small product picture. The picture stays on the store's website, we only
// keep its address. An empty box is shown if there is none or it fails to load.
import { useState } from 'react'

function ProductImage({ url }: { url: string | null }) {
  const [failed, setFailed] = useState(false)

  if (!url || failed) {
    return <div aria-hidden="true" className="size-14 shrink-0 rounded-lg bg-page" />
  }

  return (
    <img
      src={url}
      alt="" // the product name is written next to it
      loading="lazy" // only load pictures that are about to be seen
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="size-14 shrink-0 rounded-lg object-contain"
    />
  )
}

export default ProductImage
