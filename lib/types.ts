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
  cashback: number
  cashbackRate: number
  bankOffer: string
  delivery: string
  url: string
}

export interface PriceHistory {
  d7: number[]
  m3: number[]
  max: number[]
  low: number
  average: number
  high: number
}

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
  netPrice: number
  mood: DealMood
  dealScore: number
  savingsVsAverage: number
  history: PriceHistory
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
  source: 'curated' | 'supabase'
}

export interface SocialLink {
  name: string
  href: string
  icon: string
}

export interface AppSettings {
  appName: string
  tagline: string
  minOrderForCashback: number
  userCashbackPercentage: number
  minWithdrawalAmount: number
  socials: SocialLink[]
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

export interface UserMeta {
  wishlist: string[]
  alerts: PriceAlert[]
  clickouts: Clickout[]
  walletAvailable: number
  withdrawals: WithdrawalRequest[]
  notifications: boolean
}
