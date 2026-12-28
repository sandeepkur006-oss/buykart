'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { ArrowRight, Heart, LogIn } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { useAuth } from '@/components/providers/auth-provider'
import type { Product } from '@/lib/types'

export function WishlistClient({ products }: { products: Product[] }) {
  const { user, meta, initializing, openLogin } = useAuth()

  const savedProducts = useMemo(() => {
    const productMap = new Map(products.map((product) => [product.id, product]))
    return meta.wishlist
      .map((id) => productMap.get(id))
      .filter((product): product is Product => Boolean(product))
  }, [meta.wishlist, products])

  if (initializing) {
    return (
      <div className="space-y-4 px-4 pb-2 pt-4">
        <div className="h-20 animate-pulse rounded-[1.75rem] bg-surface" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-64 animate-pulse rounded-3xl bg-surface" />
          <div className="h-64 animate-pulse rounded-3xl bg-surface" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="px-4 pb-2 pt-4">
        <section className="relative overflow-hidden rounded-[1.75rem] bg-ink p-5 text-center text-background shadow-xl shadow-ink/20">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 animate-shine bg-gradient-to-r from-transparent via-glass/10 to-transparent"
          />
          <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-glass/10 text-rose">
            <Heart aria-hidden="true" className="h-6 w-6" />
          </span>
          <h1 className="relative mt-3 text-balance text-xl font-extrabold leading-tight tracking-tight">
            Save it now, buy it later
          </h1>
          <p className="relative mx-auto mt-2 max-w-[280px] text-pretty text-[13px] leading-relaxed text-slate-soft">
            Log in to keep your hearted products here and track the best price across every shopping app.
          </p>
          <button
            type="button"
            onClick={() => openLogin('Sign up to save products and track their prices across apps!')}
            className="relative mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-extrabold text-card shadow-lg shadow-brand/25 transition active:scale-95"
          >
            <LogIn aria-hidden="true" className="h-4 w-4" />
            Log In to Save Products
          </button>
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-5 px-4 pb-2 pt-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Saved For Later</p>
          <h1 className="mt-0.5 text-[26px] font-extrabold leading-tight tracking-tight text-foreground">My Wishlist</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {savedProducts.length > 0
              ? `${savedProducts.length} saved product${savedProducts.length === 1 ? '' : 's'} · tap the heart to remove`
              : 'Your hearted products live here'}
          </p>
        </div>
        {savedProducts.length > 0 && (
          <Link
            href="/search"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface px-3 py-1.5 text-[11px] font-bold text-foreground transition hover:bg-brand-soft hover:text-brand-deep"
          >
            Add more
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {savedProducts.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-line bg-card p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-soft text-rose">
            <Heart aria-hidden="true" className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-base font-extrabold text-foreground">No saved products yet</h2>
          <p className="mx-auto mt-1 max-w-[250px] text-xs leading-relaxed text-muted-foreground">
            Tap the heart on any product to keep it here and track its price.
          </p>
          <Link
            href="/deals"
            className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-xs font-extrabold text-card shadow-lg shadow-brand/25"
          >
            Explore Hot Deals
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  )
}
