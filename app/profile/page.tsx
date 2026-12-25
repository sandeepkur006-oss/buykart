import type { Metadata } from 'next'
import { ProfileClient } from '@/components/profile/profile-client'
import { getAppSettings, getProducts } from '@/lib/data'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'My Profile, Cashback Wallet & Settings',
  description: 'Manage your Buykart account, referral rewards, cashback wallet, wishlist and app preferences.',
}

export default async function ProfilePage() {
  const [settings, products] = await Promise.all([getAppSettings(), getProducts()])
  return <ProfileClient settings={settings} products={products} />
}
