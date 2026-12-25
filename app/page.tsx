import { getBanners, getProducts } from '@/lib/data'
import { HOME_SECTIONS } from '@/lib/content'
import { CashbackVault } from '@/components/home/cashback-vault'
import { HeroCarousel } from '@/components/home/hero-carousel'
import { PromoCarousel } from '@/components/home/promo-carousel'
import { ProductCard } from '@/components/product-card'
import { SectionHeading } from '@/components/section-heading'

export const revalidate = 300

export default async function HomePage() {
  const [products, banners] = await Promise.all([getProducts(), getBanners()])

  const hotDeals = [...products]
    .filter((product) => product.tags.includes('hot'))
    .sort((a, b) => b.dealScore - a.dealScore)
    .slice(0, 8)

  const hotDealsList = hotDeals.length > 0 ? hotDeals : [...products].sort((a, b) => b.dealScore - a.dealScore).slice(0, 8)

  return (
    <div className="space-y-7 pb-2 pt-3">
      <div className="space-y-4">
        <HeroCarousel banners={banners.hero} />
        <CashbackVault />
        <PromoCarousel banners={banners.promo} />
      </div>

      <section aria-label="Hot Deals" className="space-y-3">
        <SectionHeading
          eyebrow="Aaj Ke Dhamaka"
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

        return (
          <section key={section.id} aria-label={section.title} className="space-y-3">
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
