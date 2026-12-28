import type { Metadata } from 'next'
import Link from 'next/link'
import { BellPlus } from 'lucide-react'
import { getBanners, getCashbackSettings, getProducts } from '@/lib/data'
import { DealBanner } from '@/components/deals/deal-banner'
import { HowCashbackWorks } from '@/components/deals/how-cashback-works'
import { MegaHero } from '@/components/home/mega-hero'
import { SectionEmpty } from '@/components/home/section-empty'
import { ProductCard } from '@/components/product-card'
import { SearchForm } from '@/components/search-form'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Hot Deals & Loot Drops',
  description:
    'Today’s best deals curated by Buykart — compare prices across stores, check Deal Scores and earn extra cashback.',
}

export default async function DealsPage() {
  const [products, banners, cashbackSettings] = await Promise.all([
    getProducts(),
    getBanners(),
    getCashbackSettings(),
  ])

  const curated = [...products].sort((a, b) => b.dealScore - a.dealScore).slice(0, 8)
  const lootDrops = [...products].sort((a, b) => b.discountPercent - a.discountPercent).slice(0, 8)
  const cashbackBonanza = [...products]
    .sort((a, b) => b.cashback / b.price - a.cashback / a.price)
    .slice(0, 8)

  const groups = [
    {
      id: 'curated',
      tone: 'emerald' as const,
      icon: 'flame' as const,
      kicker: 'Curated For You',
      title: 'Best Deals Curated For You',
      highlight: 'Ranked by our real Deal Score, not just discount tags',
      cta: 'See all best deals',
      href: '/search?sort=deal-score',
      badge: 'TOP RATED',
      products: curated,
    },
    {
      id: 'loot',
      tone: 'midnight' as const,
      icon: 'trend' as const,
      kicker: 'Today Only',
      title: 'Today’s Super Loot Drops',
      highlight: 'Deepest price cuts across fashion, beauty & electronics',
      cta: 'See biggest discounts',
      href: '/search?sort=discount',
      badge: 'BIGGEST CUTS',
      products: lootDrops,
    },
    {
      id: 'cashback',
      tone: 'festive' as const,
      icon: 'gift' as const,
      kicker: 'Extra Savings',
      title: 'Extra Cashback Bonanza',
      highlight: 'Highest cashback rates on top-rated products',
      cta: 'Shop cashback picks',
      href: '/search?sort=best',
      badge: 'MAX CASHBACK',
      products: cashbackBonanza,
    },
  ]

  return (
    <div className="space-y-6 pb-2 pt-3">
      <div className="space-y-4">
        <div className="px-4">
          <SearchForm placeholder="Search any product to compare prices" />
        </div>
        <MegaHero banner={banners.hero[0]} />
        <HowCashbackWorks
          percentage={cashbackSettings.userCashbackPercentage}
          minOrder={cashbackSettings.minOrderForCashback}
        />
      </div>

      {groups.map((group, index) => {
        const promo = banners.deals[index]
        return (
          <section key={group.id} aria-label={promo?.title || group.title} className="space-y-3">
            <DealBanner
              tone={promo?.theme ?? group.tone}
              icon={group.icon}
              kicker={promo?.kicker || group.kicker}
              title={promo?.title || group.title}
              highlight={promo?.highlight || group.highlight}
              cta={promo?.cta || group.cta}
              href={promo?.href || group.href}
              badge={promo?.offer || group.badge}
              image={promo?.image}
            />
            {group.products.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 px-4">
                {group.products.map((product) => (
                  <ProductCard key={`${group.id}-${product.id}`} product={product} />
                ))}
              </div>
            ) : (
              <SectionEmpty hint="New deals are being verified for this collection — check back shortly." />
            )}
          </section>
        )
      })}

      <section aria-label="Set a price alert" className="px-4">
        <div className="flex items-center gap-3 rounded-[1.75rem] border border-line/70 bg-card p-4 shadow-sm shadow-ink/5">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Price Drop Alerts</p>
            <h2 className="mt-1 text-[19px] font-extrabold leading-tight tracking-tight text-foreground">
              Want a better price? We&apos;ll watch for you.
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Set a target price on any product and check your alerts for the moment it drops.
            </p>
          </div>
          <Link
            href="/alerts"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-extrabold text-background transition active:scale-95"
          >
            <BellPlus aria-hidden="true" className="h-3.5 w-3.5" />
            My alerts
          </Link>
        </div>
      </section>
    </div>
  )
}
