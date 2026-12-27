import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductDetail } from '@/components/product/product-detail'
import { getCashbackSettings, getProduct, getProducts } from '@/lib/data'
import { formatINR } from '@/lib/format'

export const revalidate = 300

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) return { title: 'Product Not Found' }

  const title = `${product.title} — ${formatINR(product.price)}`
  const cashbackCopy =
    product.cashback > 0
      ? `earn ${formatINR(product.cashback)} extra cashback`
      : 'earn extra cashback'
  const description = `${product.description} Compare prices across ${product.offers.length} apps and ${cashbackCopy} on Buykart.`.slice(
    0,
    158,
  )

  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: product.image }] },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) notFound()

  const [all, cashbackSettings] = await Promise.all([getProducts(), getCashbackSettings()])
  const sameCategory = all
    .filter((item) => item.id !== product.id && item.category === product.category)
    .sort((a, b) => b.dealScore - a.dealScore)
  const audienceMatches = all
    .filter(
      (item) =>
        item.id !== product.id &&
        !sameCategory.some((same) => same.id === item.id) &&
        (item.audience === product.audience || item.audience === 'All' || product.audience === 'All'),
    )
    .sort((a, b) => b.dealScore - a.dealScore)

  const related = [...sameCategory, ...audienceMatches].slice(0, 6)

  return <ProductDetail product={product} related={related} cashbackSettings={cashbackSettings} />
}
