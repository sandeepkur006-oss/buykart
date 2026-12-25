import { getBanners, getProducts } from '@/lib/data'
import { HOME_SECTIONS } from '@/lib/content'
import { DealBanner } from '@/components/deals/deal-banner'
import { CashbackVault } from '@/components/home/cashback-vault'
import { CategoryScroller } from '@/components/home/category-scroller'
import { MegaHero } from '@/components/home/mega-hero'
import { ProductCard } from '@/components/product-card'
import { SearchForm } from '@/components/search-form'
import { SectionHeading } from '@/components/section-heading'

export const revalidate = 300

const SECTION_ICONS: Record<string, 'flame' | 'gift' | 'trend'> = {
  hot: 'flame',
  mobiles: 'trend',
  electronics: 'trend',
  fashion: 'gift',
  beauty: 'gift',
  home: 'gift',
}

export default async function HomePage() {
  const [products, banners] = await Promise.all([getProducts(), getBanners()])

  const hotDeals = [...products]
    .filter((product) => product.tags.includes('hot'))
    .sort((a, b) => b.dealScore - a.dealScore)
    .slice(0, 8)

  const hotDealsList = hotDeals.length > 0 ? hotDeals : [...products].sort((a, b) => b.dealScore - a.dealScore).slice(0, 8)

  const hotPromo = banners.promos.hot

  return (
    <div className="space-y-5 pb-2 pt-3">
      <div className="space-y-4">
        <div className="px-4">
          <SearchForm />
        </div>
        <MegaHero banner={banners.hero[0]} />
        <CategoryScroller />
        <CashbackVault />
      </div>

      <section aria-label="Hot Deals" className="space-y-3">
        {hotPromo && (
          <DealBanner
            tone={hotPromo.theme}
            icon={SECTION_ICONS.hot}
            kicker={hotPromo.kicker}
            title={hotPromo.title}
            highlight={hotPromo.highlight}
            cta={hotPromo.cta}
            href={hotPromo.href}
            badge={hotPromo.offer}
          />
        )}
        <SectionHeading
          title="Hot Deals"
          subtitle="Handpicked price drops with verified deal scores"
          href="/deals"
          actionLabel="All deals"
        />
        <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {hotDealsList.map((product) => (
            <ProductCard key={product.id} product={product} className="w-[168px] shrink-0 snap-start" />
          ))}
        </div>
      </section>

      {HOME_SECTIONS.map((section) => {
        const items = products
          .filter((product) => section.categories.includes(product.category))
          .sort((a, b) => b.dealScore - a.dealScore)
        if (items.length === 0) return null
        const promo = banners.promos[section.id]

        return (
          <section key={section.id} aria-label={section.title} className="space-y-3">
            {promo && (
              <DealBanner
                tone={promo.theme}
                icon={SECTION_ICONS[section.id] ?? 'flame'}
                kicker={promo.kicker}
                title={promo.title}
                highlight={promo.highlight}
                cta={promo.cta}
                href={promo.href}
                badge={promo.offer}
              />
            )}
            <SectionHeading title={section.title} subtitle={section.subtitle} href={section.href} />
            <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1">
              {items.map((product) => (
                <ProductCard key={product.id} product={product} className="w-[168px] shrink-0 snap-start" />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
