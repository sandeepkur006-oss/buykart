'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Lazy image with a shimmer placeholder until it decodes. The parent element must be
 * positioned (`relative`) and sized, since the placeholder and image both fill it.
 */
export function SmartImage({
  src,
  alt,
  className,
  priority = false,
}: {
  src: string
  alt: string
  className?: string
  priority?: boolean
}) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    // Cached or server-rendered images can finish before hydration, so onLoad never fires.
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) setLoaded(true)
  }, [src])

  return (
    <>
      {!loaded && (
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-shimmer bg-[linear-gradient(90deg,var(--surface)_25%,var(--card)_50%,var(--surface)_75%)] bg-[length:200%_100%]"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn('block transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0', className)}
      />
    </>
  )
}
