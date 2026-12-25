import type { StoreInfo } from '@/lib/stores'
import { cn } from '@/lib/utils'

/**
 * Brand logo rendered straight onto the card surface: no background box, no border.
 * The empty alt is intentional — the store name is always shown next to the logo.
 */
export function StoreLogo({
  store,
  className,
  priority = false,
}: {
  store: StoreInfo
  className?: string
  priority?: boolean
}) {
  return (
    <img
      src={store.logo}
      alt=""
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      draggable={false}
      className={cn('select-none rounded-[22%] object-contain', className)}
    />
  )
}
