import type { Photo } from '../data/wedding'

interface Props {
  photo: Photo
  className?: string
  eager?: boolean
  sizes?: string
}

export function Picture({ photo, className = '', eager = false, sizes }: Props) {
  return (
    <img
      className={className}
      src={photo.src}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      sizes={sizes}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}
