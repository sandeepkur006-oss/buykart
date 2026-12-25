import type { Metadata } from 'next'
import { WishlistClient } from '@/components/wishlist/wishlist-client'
import { getProducts } from '@/lib/data'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'My Wishlist',
  description: 'Your saved products on Buykart — compare prices across shopping apps and never miss a price drop.',
}

export default async function WishlistPage() {
  const products = await getProducts()
  return <WishlistClient products={products} />
}
