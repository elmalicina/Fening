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
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-full object-contain mix-blend-multiply"
      />
    </div>
  )
}

export default ProductImage
