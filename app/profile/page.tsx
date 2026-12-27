import type { Metadata } from 'next'
import { ProfileClient } from '@/components/profile/profile-client'
import { getCashbackSettings, getProducts } from '@/lib/data'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'My Profile, Cashback Wallet & Settings',
  description: 'Manage your Buykart account, referral rewards, cashback wallet, withdraw real money and app preferences.',
}

export default async function ProfilePage() {
  const [cashbackSettings, products] = await Promise.all([getCashbackSettings(), getProducts()])
  return <ProfileClient cashbackSettings={cashbackSettings} products={products} />
}
