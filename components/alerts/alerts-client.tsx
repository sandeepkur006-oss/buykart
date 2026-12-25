'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BellRing, Clock3, Loader2, LogIn, Trash2, TrendingDown } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { formatINR } from '@/lib/format'
import { STORES } from '@/lib/stores'
import type { PriceAlert, Product } from '@/lib/types'

function PriceDrops({ products }: { products: Product[] }) {
  const drops = [...products]
    .filter((product) => product.mood !== 'fake')
    .sort((a, b) => b.discountPercent - a.discountPercent)
    .slice(0, 4)

  if (drops.length === 0) return null

  return (
    <section aria-label="Today's biggest price drops" className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Verified Drops</p>
          <h2 className="text-[21px] font-extrabold leading-tight tracking-tight text-foreground">
            Today&apos;s Biggest Price Drops
          </h2>
        </div>
        <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-extrabold text-brand-deep">
          Real deals only
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {drops.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}

export function AlertsClient({ products }: { products: Product[] }) {
  const { user, meta, initializing, openLogin, removeAlert } = useAuth()
  const { toast } = useToast()
  const [busyId, setBusyId] = useState<string | null>(null)

  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), [products])

  const items = useMemo(
    () =>
      meta.alerts
        .map((alert) => ({ alert, product: productMap.get(alert.productId) }))
        .filter((item): item is { alert: PriceAlert; product: Product } => Boolean(item.product)),
    [meta.alerts, productMap],
  )

  const handleRemove = async (alertId: string) => {
    setBusyId(alertId)
    const ok = await removeAlert(alertId)
    setBusyId(null)
    if (ok) toast('Price alert removed')
  }

  if (initializing) {
    return (
      <div className="space-y-4 px-4 pb-2 pt-4">
        <div className="h-36 animate-pulse rounded-[1.75rem] bg-surface" />
        <div className="h-24 animate-pulse rounded-3xl bg-surface" />
        <div className="h-24 animate-pulse rounded-3xl bg-surface" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="space-y-6 px-4 pb-2 pt-4">
        <section className="relative overflow-hidden rounded-[1.75rem] bg-ink p-5 text-center text-background shadow-xl shadow-ink/20">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 animate-shine bg-gradient-to-r from-transparent via-glass/10 to-transparent"
          />
          <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-glass/10 text-brand">
            <BellRing aria-hidden="true" className="h-6 w-6" />
          </span>
          <h1 className="relative mt-3 text-balance text-xl font-extrabold leading-tight tracking-tight">
            Never miss a price drop
          </h1>
          <p className="relative mx-auto mt-2 max-w-[280px] text-pretty text-[13px] leading-relaxed text-slate-soft">
            Log in to set target prices on any product and we&apos;ll flag it here the moment prices fall.
          </p>
          <button
            type="button"
            onClick={() => openLogin('Log in to set price drop alerts and track every target price!')}
            className="relative mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-extrabold text-card shadow-lg shadow-brand/25 transition active:scale-95"
          >
            <LogIn aria-hidden="true" className="h-4 w-4" />
            Log In to Set Alerts
          </button>
        </section>

        <PriceDrops products={products} />
      </div>
    )
  }

  return (
    <div className="space-y-6 px-4 pb-2 pt-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Price Tracker</p>
        <h1 className="mt-0.5 text-[26px] font-extrabold leading-tight tracking-tight text-foreground">
          Price Drop Alerts
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {items.length > 0
            ? `Tracking ${items.length} target price${items.length === 1 ? '' : 's'} for you.`
            : 'Set a target price on any product to start tracking.'}
        </p>
      </div>

      {items.length > 0 ? (
        <ul className="space-y-3">
          {items.map(({ alert, product }) => {
            const store = STORES[product.bestOffer.store]
            const hit = product.price <= alert.targetPrice
            const gap = product.price - alert.targetPrice
            const busy = busyId === alert.id

            return (
              <li
                key={alert.id}
                className="rounded-[1.5rem] border border-line/70 bg-card p-3 shadow-sm shadow-ink/5"
              >
                <div className="flex gap-3">
                  <Link
                    href={`/product/${product.id}`}
                    aria-label={product.title}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-surface"
                  >
                    <img src={product.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{product.brand}</p>
                    <Link
                      href={`/product/${product.id}`}
                      className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-foreground"
                    >
                      {product.title}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="inline-flex items-center gap-1 rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-extrabold text-foreground">
                        <img src={store.logo} alt="" className="h-3.5 w-3.5 object-contain" />
                        {store.name} · {formatINR(product.price)}
                      </span>
                      <span className="text-[11px] font-bold text-brand-deep">Target {formatINR(alert.targetPrice)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(alert.id)}
                    disabled={busy}
                    aria-label={`Remove price alert for ${product.title}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-muted-foreground transition active:scale-90 disabled:opacity-60"
                  >
                    {busy ? (
                      <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/70 pt-3">
                  {hit ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1.5 text-[11px] font-extrabold text-brand-deep">
                      <TrendingDown aria-hidden="true" className="h-3.5 w-3.5" />
                      Target hit — buy now!
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-2.5 py-1.5 text-[11px] font-extrabold text-amber">
                      <Clock3 aria-hidden="true" className="h-3.5 w-3.5" />
                      {formatINR(gap)} to go
                    </span>
                  )}
                  <Link
                    href={`/product/${product.id}`}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[11px] font-extrabold text-background transition active:scale-95"
                  >
                    View deal
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-line bg-card p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
            <BellRing aria-hidden="true" className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-base font-extrabold text-foreground">No price alerts yet</h2>
          <p className="mx-auto mt-1 max-w-[270px] text-xs leading-relaxed text-muted-foreground">
            Open any product and tap <span className="font-bold text-foreground">Set Price Alert</span> to name your price.
            We&apos;ll flag it here when it drops.
          </p>
          <Link
            href="/deals"
            className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-xs font-extrabold text-card shadow-lg shadow-brand/25"
          >
            Browse Hot Deals
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <PriceDrops products={products} />
    </div>
  )
}
