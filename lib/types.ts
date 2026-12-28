import type { StoreId } from './stores'

export type Category =
  | 'Mobiles'
  | 'Electronics'
  | 'Fashion'
  | 'Beauty'
  | 'Home & Kitchen'
  | 'Footwear'
  | 'Watches'

export type Audience = 'All' | 'Men' | 'Women' | 'Kids' | 'Baby'

export type DealMood = 'loot' | 'fake' | 'wait'

export type ProductTag = 'hot' | 'trending' | 'premium'

export interface StoreOffer {
  store: StoreId
  price: number
  mrp: number
  discountPercent: number
  /** Real cashback in rupees when the store data provides it; 0 means "Extra Cashback" applies. */
  cashback: number
  cashbackRate: number
  bankOffer: string
  delivery: string
  url: string
}

/** A row from the Supabase `partner_stores` table shown in the Cashback Vault. */
export interface PartnerStore {
  id: string
  name: string
  logoUrl: string
  cashbackText: string
  affiliateUrl: string
  bgColor: string
  description: string
  displayOrder: number
}

/** An announcement from the Admin Panel (`app_notifications` / `notifications`). */
export interface AdminNotification {
  id: string
  title: string
  message: string
  link: string
  createdAt: string
}

export type AuthMode = 'login' | 'signup'

export interface Product {
  id: string
  title: string
  brand: string
  category: Category
  audience: Audience
  description: string
  image: string
  highlight: string
  mrp: number
  price: number
  discountPercent: number
  rating: number
  reviews: number
  offers: StoreOffer[]
  bestOffer: StoreOffer
  cashback: number
  /** Mirrors `estimated_cashback` from the products feed; 0 renders as "Extra Cashback". */
  estimatedCashback: number
  netPrice: number
  mood: DealMood
  dealScore: number
  tags: ProductTag[]
  source: 'buykart' | 'supabase'
}

export interface HeroBanner {
  id: string
  title: string
  subtitle: string
  badge: string
  cta: string
  image: string
  href: string
  source: 'curated' | 'supabase'
}

export type PromoTheme = 'emerald' | 'midnight' | 'festive'

export interface PromoBanner {
  id: string
  kicker: string
  title: string
  highlight: string
  subtitle: string
  cta: string
  href: string
  theme: PromoTheme
  offer: string
  /** Admin-uploaded banner artwork from Supabase `banners.image_url`. */
  image?: string
  source: 'curated' | 'supabase'
}

export interface SocialLink {
  name: string
  href: string
  icon: string
}

export interface AppSettings {
  appName: string
  logoUrl: string
  tagline: string
  minOrderForCashback: number
  userCashbackPercentage: number
  minWithdrawalAmount: number
  socials: SocialLink[]
}

/** Live values from Supabase `cashback_settings`. */
export interface CashbackSettings {
  userCashbackPercentage: number
  minOrderForCashback: number
  minWithdrawalAmount: number
}

export interface PriceAlert {
  id: string
  productId: string
  targetPrice: number
  createdAt: string
  /** Set the first time the live price reaches the target, so a drop notifies once. */
  triggeredAt?: string
  triggeredPrice?: number
}

export type ClickoutStatus = 'pending' | 'confirmed'

export interface Clickout {
  id: string
  orderRef: string
  productId: string
  store: StoreId
  price: number
  cashback: number
  at: string
  status: ClickoutStatus
  confirmedAt?: string
}

export interface WithdrawalRequest {
  id: string
  amount: number
  upiId: string
  at: string
  status: 'requested'
}

export type WithdrawalMethod = 'gpay_upi' | 'phonepe_paytm' | 'bank_transfer' | 'gift_voucher'

export type WithdrawalStatus = 'processing' | 'approved' | 'paid' | 'rejected'

/** A row from the Supabase `withdrawals` table. */
export interface WithdrawalRecord {
  id: string
  amount: number
  method: WithdrawalMethod
  payoutDetails: Record<string, string>
  status: WithdrawalStatus
  createdAt: string
}

export interface WithdrawalInput {
  amount: number
  method: WithdrawalMethod
  payoutDetails: Record<string, string>
}

export interface UserMeta {
  wishlist: string[]
  alerts: PriceAlert[]
  clickouts: Clickout[]
  walletAvailable: number
  withdrawals: WithdrawalRequest[]
  notifications: boolean
}
