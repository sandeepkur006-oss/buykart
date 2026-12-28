import { getBanners, getPartnerStores, getProducts } from '@/lib/data'
import { HOME_SECTIONS } from '@/lib/content'
import { DealBanner } from '@/components/deals/deal-banner'
import { CashbackVault } from '@/components/home/cashback-vault'
import { CategoryScroller } from '@/components/home/category-scroller'
import { MegaHero } from '@/components/home/mega-hero'
import { SectionEmpty } from '@/components/home/section-empty'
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
  const [products, banners, partnerStores] = await Promise.all([getProducts(), getBanners(), getPartnerStores()])

  const taggedHot = products.filter((product) => product.tags.includes('hot'))
  const hotDealsList = (taggedHot.length > 0 ? taggedHot : products)
    .slice()
    .sort((a, b) => b.dealScore - a.dealScore)

  const hotPromo = banners.promos.hot

  return (
    <div className="space-y-5 pb-2 pt-3">
      <div className="space-y-4">
        <div className="px-4">
          <SearchForm />
        </div>
        <MegaHero banner={banners.hero[0]} />
        <CategoryScroller />
        <CashbackVault stores={partnerStores} />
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
            image={hotPromo.image}
          />
        )}
        <SectionHeading
          title="Hot Deals"
          subtitle="Handpicked price drops with verified deal scores"
          href="/deals"
          actionLabel="All deals"
        />
        {hotDealsList.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 px-4">
            {hotDealsList.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <SectionEmpty hint="Today’s hottest price drops are being verified right now — check back soon." />
        )}
      </section>

      {HOME_SECTIONS.map((section) => {
        const items = products
          .filter((product) => section.categories.includes(product.category))
          .sort((a, b) => b.dealScore - a.dealScore)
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
                image={promo.image}
              />
            )}
            <SectionHeading title={section.title} subtitle={section.subtitle} href={section.href} />
            {items.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 px-4">
                {items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <SectionEmpty hint={`New ${section.title} deals are coming soon — check back shortly.`} />
            )}
          </section>
        )
      })}
    </div>
  )
}
