'use client'

import Link from 'next/link'
import { Heart, Star } from 'lucide-react'
import { StoreLogo } from '@/components/store-logo'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { SmartImage } from '@/components/ui/smart-image'
import { formatCount, formatINR } from '@/lib/format'
import { STORES } from '@/lib/stores'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const { meta, toggleWishlist } = useAuth()
  const { toast } = useToast()
  const saved = meta.wishlist.includes(product.id)
  const store = STORES[product.bestOffer.store]

  const handleWishlist = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const result = await toggleWishlist(product.id)
    if (result === 'added') toast('Saved to your wishlist', 'success')
    if (result === 'removed') toast('Removed from wishlist')
  }

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-3xl border border-line/70 bg-card shadow-sm shadow-ink/5 transition-all duration-300 hover:shadow-lg hover:shadow-ink/10',
        className,
      )}
    >
      <Link href={`/product/${product.id}`} className="flex flex-1 flex-col">
        <div className="relative aspect-square overflow-hidden rounded-t-3xl bg-surface">
          <SmartImage
            src={product.image}
            alt={product.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
          <span
            className={cn(
              'absolute left-2.5 top-2.5 rounded-full px-2 py-1 text-[10px] font-extrabold leading-none tracking-wide',
              product.discountPercent >= 50 ? 'bg-rose text-card' : 'bg-brand text-card',
            )}
          >
            {product.discountPercent}% OFF
          </span>
          {product.mood === 'fake' && (
            <span className="absolute bottom-2.5 left-2.5 rounded-full bg-card/95 px-2 py-1 text-[10px] font-extrabold leading-none text-rose shadow-sm">
              Fake Discount?
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{product.brand}</p>
          <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-foreground">{product.title}</h3>

          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-lg font-extrabold tracking-tight text-foreground">{formatINR(product.price)}</span>
            <span className="text-xs font-medium text-muted-foreground line-through">{formatINR(product.mrp)}</span>
          </div>

          <p className="mt-1 w-fit rounded-full bg-amber-soft px-2 py-0.5 text-[10px] font-bold leading-relaxed text-amber">
            {product.estimatedCashback > 0 ? `+${formatINR(product.estimatedCashback)} Cashback` : 'Extra Cashback'}
          </p>

          <div className="mt-2 flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-0.5 rounded-md bg-brand-soft px-1.5 py-0.5 font-bold text-brand-deep">
              <Star aria-hidden="true" className="h-3 w-3 fill-brand-deep" />
              {product.rating > 0 ? product.rating.toFixed(1) : 'New'}
            </span>
            {product.reviews > 0 && <span>{formatCount(product.reviews)} ratings</span>}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <StoreLogo store={store} className="h-5 w-5 shrink-0" />
              <span className="truncate text-[11px] font-bold text-foreground">on {store.name}</span>
            </span>
            <span className="shrink-0 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-extrabold text-foreground">
              Deal {product.dealScore}
            </span>
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={handleWishlist}
        aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
        aria-pressed={saved}
        className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-card/95 text-foreground shadow-sm shadow-ink/10 backdrop-blur transition active:scale-90"
      >
        <Heart aria-hidden="true" className={cn('h-4 w-4', saved && 'fill-rose text-rose')} />
      </button>
    </article>
  )
}
