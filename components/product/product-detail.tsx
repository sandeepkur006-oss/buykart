'use client'

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowLeft,
  BellPlus,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Heart,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react'
import { DealScoreRing } from '@/components/deal-score-ring'
import { PriceAlertSheet } from '@/components/product/price-alert-sheet'
import { ProductCard } from '@/components/product-card'
import { SectionHeading } from '@/components/section-heading'
import { StoreLogo } from '@/components/store-logo'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { DEAL_MOOD_META } from '@/lib/catalog'
import { CASHBACK_CONFIRM_DAYS, cashbackExampleText, cashbackRuleText } from '@/lib/cashback'
import { formatCount, formatINR } from '@/lib/format'
import { openInShoppingApp } from '@/lib/shopping-app'
import { STORES } from '@/lib/stores'
import type { CashbackSettings, Product, StoreOffer } from '@/lib/types'
import { cn } from '@/lib/utils'

const GALLERY = [
  { key: 'full', label: 'Full view', zoom: 'scale-100' },
  { key: 'detail', label: 'Detail zoom', zoom: 'scale-[1.8] origin-[35%_30%]' },
  { key: 'close', label: 'Close-up', zoom: 'scale-[2.15] origin-[68%_66%]' },
] as const

const MOOD_TONES: Record<'brand' | 'rose' | 'amber', { box: string; text: string; icon: typeof ShieldCheck }> = {
  brand: { box: 'border-brand/25 bg-brand-soft', text: 'text-brand-deep', icon: ShieldCheck },
  rose: { box: 'border-rose/25 bg-rose-soft', text: 'text-rose', icon: AlertTriangle },
  amber: { box: 'border-amber/25 bg-amber-soft', text: 'text-amber', icon: Clock3 },
}

export function ProductDetail({
  product,
  related,
  cashbackSettings,
}: {
  product: Product
  related: Product[]
  cashbackSettings: CashbackSettings
}) {
  const { user, meta, openLogin, toggleWishlist, trackClickout } = useAuth()
  const { toast } = useToast()
  const [slide, setSlide] = useState(0)
  const [alertOpen, setAlertOpen] = useState(false)
  const touchStartX = useRef<number | null>(null)

  const saved = meta.wishlist.includes(product.id)
  const existingAlert = meta.alerts.find((alert) => alert.productId === product.id)
  const bestStore = STORES[product.bestOffer.store]
  const moodMeta = DEAL_MOOD_META[product.mood]
  const moodTone = MOOD_TONES[moodMeta.tone]
  const MoodIcon = moodTone.icon

  const sortedOffers = useMemo(() => [...product.offers].sort((a, b) => a.price - b.price), [product.offers])

  const handleBuy = (offer: StoreOffer) => {
    if (!user) {
      openLogin('Create your free Buykart account to earn cashback on this order and track it in your wallet!')
      return
    }
    openInShoppingApp(offer.url, offer.url, STORES[offer.store].name)
    void trackClickout({
      productId: product.id,
      store: offer.store,
      price: offer.price,
      cashback: offer.cashback,
    }).then((result) => {
      if (result === 'tracked') {
        toast(`Tracking ${formatINR(offer.cashback)} cashback on ${STORES[offer.store].name}`, 'success')
      } else if (result === 'duplicate') {
        toast('This order is already being tracked in your wallet', 'success')
      }
    })
  }

  const handleWishlist = async () => {
    const result = await toggleWishlist(product.id)
    if (result === 'added') toast('Saved to your wishlist', 'success')
    if (result === 'removed') toast('Removed from wishlist')
  }

  const handleAlertClick = () => {
    if (!user) {
      openLogin('Create your free Buykart account to set a price alert and get notified the moment it drops!')
      return
    }
    setAlertOpen(true)
  }

  return (
    <div className="pb-2">
      <section aria-label="Product images" className="relative">
        <div
          className="relative aspect-square w-full overflow-hidden bg-surface"
          onTouchStart={(event) => {
            touchStartX.current = event.touches[0].clientX
          }}
          onTouchEnd={(event) => {
            if (touchStartX.current === null) return
            const delta = event.changedTouches[0].clientX - touchStartX.current
            touchStartX.current = null
            if (Math.abs(delta) > 42) {
              setSlide((previous) => (previous + (delta < 0 ? 1 : GALLERY.length - 1)) % GALLERY.length)
            }
          }}
        >
          <AnimatePresence initial={false} mode="wait">
            <motion.img
              key={GALLERY[slide].key}
              src={product.image}
              alt={`${product.title} — ${GALLERY[slide].label}`}
              draggable={false}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              initial={{ opacity: 0.35, scale: 1.015 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className={cn('absolute inset-0 h-full w-full object-cover', GALLERY[slide].zoom)}
            />
          </AnimatePresence>

          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
            <Link
              href="/"
              aria-label="Back to home"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md shadow-ink/10 backdrop-blur transition active:scale-90"
            >
              <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            </Link>
            <button
              type="button"
              onClick={handleWishlist}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={saved}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md shadow-ink/10 backdrop-blur transition active:scale-90"
            >
              <Heart aria-hidden="true" className={cn('h-5 w-5', saved && 'fill-rose text-rose')} />
            </button>
          </div>

          <div className="absolute bottom-8 left-4 flex items-center gap-2">
            {GALLERY.map((item, index) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setSlide(index)}
                aria-label={`View ${item.label}`}
                aria-pressed={slide === index}
                className={cn(
                  'relative h-14 w-14 overflow-hidden rounded-xl border-2 bg-surface shadow-sm transition',
                  slide === index ? 'border-brand ring-2 ring-brand/25' : 'border-card',
                )}
              >
                <img
                  src={product.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={cn('h-full w-full object-cover', item.zoom)}
                />
              </button>
            ))}
          </div>
          <span className="absolute bottom-8 right-4 rounded-full bg-ink/70 px-2 py-1 text-[10px] font-bold text-background backdrop-blur">
            HD · {slide + 1}/{GALLERY.length}
          </span>
        </div>
      </section>

      <div className="relative -mt-5 space-y-5 rounded-t-[2rem] bg-background px-4 pt-5">
        <section aria-label="Product summary">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-deep">
                {product.brand} · {product.category}
              </p>
              <h1 className="mt-1 text-balance text-[22px] font-extrabold leading-tight tracking-tight text-foreground">
                {product.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-1.5 py-0.5 font-bold text-brand-deep">
                  <Star aria-hidden="true" className="h-3 w-3 fill-brand-deep" />
                  {product.rating > 0 ? product.rating.toFixed(1) : 'New'}
                </span>
                {product.reviews > 0 && <span>{formatCount(product.reviews)} ratings</span>}
                <span aria-hidden="true" className="h-1 w-1 rounded-full bg-slate-soft" />
                <span>{product.offers.length} stores compared</span>
              </div>
            </div>
            <DealScoreRing score={product.dealScore} />
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-x-2.5 gap-y-1">
            <span className="text-[32px] font-extrabold leading-none tracking-tight text-foreground">
              {formatINR(product.price)}
            </span>
            <span className="pb-0.5 text-sm font-medium text-muted-foreground line-through">
              {formatINR(product.mrp)}
            </span>
            <span className="mb-0.5 rounded-full bg-rose-soft px-2 py-1 text-[11px] font-extrabold leading-none text-rose">
              {product.discountPercent}% OFF
            </span>
          </div>
          <p className="mt-1.5 text-xs font-medium text-muted-foreground">
            Lowest price across {product.offers.length} apps · Inclusive of all taxes
          </p>
        </section>

        <section
          aria-label="Fake discount check"
          className={cn('flex gap-3 rounded-2xl border p-3.5', moodTone.box)}
        >
          <MoodIcon aria-hidden="true" className={cn('mt-0.5 h-5 w-5 shrink-0', moodTone.text)} />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Fake-Discount Detector
            </p>
            <p className={cn('mt-0.5 text-sm font-extrabold', moodTone.text)}>{moodMeta.label}</p>
            <p className="mt-1 text-xs leading-relaxed text-foreground/75">{moodMeta.hint}</p>
          </div>
        </section>

        <section aria-label="Product details">
          {product.highlight && <p className="text-sm font-bold leading-relaxed text-foreground">{product.highlight}</p>}
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{product.description}</p>
        </section>

        <section
          aria-label="Best deal recommendation"
          className="overflow-hidden rounded-[1.75rem] bg-ink p-4 text-background shadow-xl shadow-ink/20"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-card">
              <Sparkles aria-hidden="true" className="h-3 w-3" />
              Best Deal
            </span>
            <span className="text-[11px] font-semibold text-slate-soft">
              Lowest of {product.offers.length} shopping apps
            </span>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center">
              <StoreLogo store={bestStore} className="h-full w-full" priority />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-extrabold text-background">{bestStore.name}</p>
              <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-soft">
                {product.estimatedCashback > 0
                  ? `${formatINR(product.price)} +${formatINR(product.estimatedCashback)} Cashback`
                  : `${formatINR(product.price)} + Extra Cashback`}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-soft">Net effective</p>
              <p className="text-[22px] font-extrabold leading-tight tracking-tight text-brand">
                {formatINR(product.netPrice)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleBuy(product.bestOffer)}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-extrabold text-card shadow-lg shadow-brand/25 transition hover:bg-brand-deep active:scale-[0.99]"
          >
            Buy Now on {bestStore.name}
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
          </button>
          <p className="mt-2.5 text-center text-[10px] font-medium leading-relaxed text-slate-soft">
            {`${cashbackRuleText(
              cashbackSettings.userCashbackPercentage,
              cashbackSettings.minOrderForCashback,
            )} Cashback confirms in ${CASHBACK_CONFIRM_DAYS} days — follow it in your wallet.`}
          </p>
          <p className="mt-2 rounded-xl bg-glass/10 px-3 py-2 text-[10px] font-medium leading-relaxed text-slate-soft">
            {cashbackExampleText(cashbackSettings.userCashbackPercentage)}
          </p>
        </section>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleAlertClick}
            className={cn(
              'flex h-12 items-center justify-center gap-2 rounded-2xl border text-xs font-extrabold transition active:scale-[0.98]',
              existingAlert ? 'border-brand bg-brand-soft text-brand-deep' : 'border-line bg-card text-foreground',
            )}
          >
            {existingAlert ? (
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
            ) : (
              <BellPlus aria-hidden="true" className="h-4 w-4" />
            )}
            {existingAlert ? `Alert at ${formatINR(existingAlert.targetPrice)}` : 'Set Price Alert'}
          </button>
          <button
            type="button"
            onClick={handleWishlist}
            className={cn(
              'flex h-12 items-center justify-center gap-2 rounded-2xl border text-xs font-extrabold transition active:scale-[0.98]',
              saved ? 'border-rose/30 bg-rose-soft text-rose' : 'border-line bg-card text-foreground',
            )}
          >
            <Heart aria-hidden="true" className={cn('h-4 w-4', saved && 'fill-rose')} />
            {saved ? 'Saved to Wishlist' : 'Save to Wishlist'}
          </button>
        </div>

        <section aria-labelledby="compare-prices-title">
          <div className="mb-3">
            <h2 id="compare-prices-title" className="text-xl font-extrabold leading-tight tracking-tight text-foreground">
              Compare Prices Across All Stores
            </h2>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">
              Serial-wise from lowest to highest · refreshed today
            </p>
          </div>

          <ol className="space-y-2.5">
            {sortedOffers.map((offer, index) => {
              const store = STORES[offer.store]
              const isLowest = index === 0
              return (
                <motion.li
                  key={offer.store}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
                  className={cn(
                    'rounded-3xl border bg-card p-3.5 shadow-sm shadow-ink/5',
                    isLowest ? 'border-brand/40 ring-1 ring-brand/10' : 'border-line/70',
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold',
                        isLowest ? 'bg-brand text-card' : 'bg-surface text-muted-foreground',
                      )}
                    >
                      {index + 1}
                    </span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center">
                      <StoreLogo store={store} className="h-full w-full" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-extrabold text-foreground">{store.name}</p>
                        {isLowest && (
                          <span className="shrink-0 rounded-full bg-brand px-1.5 py-0.5 text-[9px] font-extrabold leading-none tracking-wide text-card">
                            LOWEST
                          </span>
                        )}
                      </div>
                      {offer.bankOffer && (
                        <p className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">{offer.bankOffer}</p>
                      )}
                      {offer.delivery && (
                        <p className="mt-0.5 text-[10px] font-semibold text-brand-deep">{offer.delivery}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[17px] font-extrabold leading-tight tracking-tight text-foreground">
                        {formatINR(offer.price)}
                      </p>
                      <p className="text-[11px] font-medium text-muted-foreground line-through">
                        {formatINR(offer.mrp)}
                      </p>
                      <p className="text-[10px] font-extrabold text-rose">{offer.discountPercent}% off</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-extrabold text-amber">
                        {offer.cashback > 0 ? `+${formatINR(offer.cashback)} Cashback` : 'Extra Cashback'}
                      </p>
                      {offer.cashback > 0 && (
                        <p className="mt-0.5 text-[10px] font-medium text-muted-foreground">
                          Net effective {formatINR(offer.price - offer.cashback)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBuy(offer)}
                      className={cn(
                        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold transition active:scale-95',
                        isLowest
                          ? 'bg-brand text-card shadow-md shadow-brand/25'
                          : 'bg-ink text-background',
                      )}
                    >
                      Buy Now
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.li>
              )
            })}
          </ol>

          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Prices change frequently on shopping apps. Confirm the final price on the store page before paying — Buykart
            may earn a commission on your order, and you get a share as cashback.
          </p>
        </section>
      </div>

      {related.length > 0 && (
        <section aria-label="You may also like" className="mt-7 space-y-3">
          <SectionHeading eyebrow="Similar Picks" title="You May Also Like" subtitle="Great deal scores in the same category" />
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} className="w-[168px] shrink-0 snap-start" />
            ))}
          </div>
        </section>
      )}

      <PriceAlertSheet open={alertOpen} product={product} onClose={() => setAlertOpen(false)} />
    </div>
  )
}
