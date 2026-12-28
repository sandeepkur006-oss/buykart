import type { Audience, AppSettings, CashbackSettings, Category, HeroBanner, PromoBanner, SocialLink } from './types'
import { STORES, type StoreId } from './stores'

export const HERO_BANNERS: HeroBanner[] = [
  {
    id: 'hero-fashion',
    title: 'Mega Fashion Loot',
    subtitle: 'Top brands, up to 70% OFF + extra cashback on every order.',
    badge: 'Trending Now',
    cta: 'Shop Fashion',
    image: '/banners/hero-fashion.jpg',
    href: '/search?cat=Fashion',
    source: 'curated',
  },
  {
    id: 'hero-mobiles',
    title: 'Flagship Smartphones',
    subtitle: 'Lowest price guaranteed across 6 shopping apps — compare before you buy.',
    badge: 'Price Drop Live',
    cta: 'Compare Mobiles',
    image: '/banners/hero-mobiles.jpg',
    href: '/search?cat=Mobiles',
    source: 'curated',
  },
  {
    id: 'hero-beauty',
    title: 'Beauty & Essentials',
    subtitle: 'Daily steals with real cashback credited to your Buykart wallet.',
    badge: 'Fresh Steals',
    cta: 'Explore Beauty',
    image: '/banners/hero-beauty.jpg',
    href: '/search?cat=Beauty',
    source: 'curated',
  },
]

export const CATEGORY_TILES: { id: string; label: string; image: string; href: string }[] = [
  { id: 'electronics', label: 'Electronics', image: '/categories/electronics.png', href: '/search?cat=Electronics' },
  { id: 'all', label: 'All', image: '/categories/all.png', href: '/search' },
  { id: 'fashion', label: 'Fashion', image: '/categories/fashion.png', href: '/search?cat=Fashion' },
  { id: 'beauty', label: 'Beauty', image: '/categories/beauty.png', href: '/search?cat=Beauty' },
  { id: 'mobiles', label: 'Mobiles', image: '/categories/mobiles.png', href: '/search?cat=Mobiles' },
  { id: 'home', label: 'Home', image: '/categories/home.png', href: '/search?cat=Home%20%26%20Kitchen' },
]

/** Wide promo banner shown above each Home section; overridable from Supabase `banners`. */
export const SECTION_PROMOS: Record<string, PromoBanner> = {
  hot: {
    id: 'section-hot',
    kicker: 'Aaj Ke Dhamaka',
    title: 'Best Deals Curated For You',
    highlight: 'Lowest prices across 8 apps + real cashback',
    subtitle: 'Ranked by Buykart Deal Score, not just discount tags',
    cta: 'Shop Hot Deals',
    href: '/deals',
    theme: 'emerald',
    offer: 'TOP RATED',
    source: 'curated',
  },
  mobiles: {
    id: 'section-mobiles',
    kicker: 'Flagship Week',
    title: 'Smartphones At Their Lowest Price',
    highlight: 'Price-drop verified across 6 shopping apps',
    subtitle: 'Compare every store before you buy',
    cta: 'Compare Mobiles',
    href: '/search?cat=Mobiles',
    theme: 'midnight',
    offer: 'LOWEST',
    source: 'curated',
  },
  electronics: {
    id: 'section-electronics',
    kicker: 'Gadget Fest',
    title: 'Audio, Wearables & Laptop Loot',
    highlight: 'Up to 60% OFF + extra cashback',
    subtitle: 'Earbuds, smartwatches and more at verified lows',
    cta: 'Shop Electronics',
    href: '/search?cat=Electronics',
    theme: 'emerald',
    offer: '-60%',
    source: 'curated',
  },
  fashion: {
    id: 'section-fashion',
    kicker: 'Fashion Fest',
    title: 'Mega Fashion & Lifestyle Loot',
    highlight: 'Up to 70% OFF + extra cashback',
    subtitle: 'Myntra, Ajio, Meesho & more in one place',
    cta: 'Shop Fashion',
    href: '/search?cat=Fashion',
    theme: 'festive',
    offer: '-70%',
    source: 'curated',
  },
  beauty: {
    id: 'section-beauty',
    kicker: 'Daily Steals',
    title: 'Beauty & Essentials Bonanza',
    highlight: 'Fresh deals every day + real cashback',
    subtitle: 'Nykaa, Mamaearth, Shyaway & more',
    cta: 'Explore Beauty',
    href: '/search?cat=Beauty',
    theme: 'midnight',
    offer: '+12%',
    source: 'curated',
  },
  home: {
    id: 'section-home',
    kicker: 'Ghar Special',
    title: 'Smart Picks For Every Indian Home',
    highlight: 'Kitchen, bedding & appliances from ₹199',
    subtitle: 'Compare prices across Amazon, Flipkart & Croma',
    cta: 'Shop Home & Kitchen',
    href: '/search?cat=Home%20%26%20Kitchen',
    theme: 'emerald',
    offer: '₹199+',
    source: 'curated',
  },
}

export const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Shop via Buykart',
    description: 'Pick a product, compare every app and tap Buy Now on the best price.',
  },
  {
    step: '02',
    title: 'We track your order',
    description: 'Your shopping trip is tracked automatically — no codes or coupons needed.',
  },
  {
    step: '03',
    title: 'Get cashback in wallet',
    description: 'Once the store confirms your order, your share of Buykart’s commission lands in your wallet as real cashback.',
  },
]

export const POPULAR_SEARCHES = [
  'iPhone 16',
  'boAt earbuds',
  'Kanjeevaram saree',
  'Vitamin C serum',
  'Mixer grinder',
  'Smartwatch',
  'Running sneakers',
  'Air fryer',
]

export const AUDIENCE_FILTERS: { value: Audience | 'All'; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Men', label: 'Men (Gents)' },
  { value: 'Women', label: 'Women' },
  { value: 'Kids', label: 'Kids & Baby' },
]

export const CATEGORY_FILTERS: Category[] = [
  'Mobiles',
  'Electronics',
  'Fashion',
  'Beauty',
  'Home & Kitchen',
  'Footwear',
  'Watches',
]

export const STORE_FILTERS: StoreId[] = [
  'amazon',
  'flipkart',
  'myntra',
  'meesho',
  'ajio',
  'croma',
  'tatacliq',
  'shopsy',
]

export const PRICE_BUCKETS: { id: string; label: string; min: number; max: number | null }[] = [
  { id: 'under-499', label: 'Under ₹499', min: 0, max: 499 },
  { id: '500-999', label: '₹500 – ₹999', min: 500, max: 999 },
  { id: '1000-4999', label: '₹1,000 – ₹4,999', min: 1000, max: 4999 },
  { id: '5000-19999', label: '₹5,000 – ₹19,999', min: 5000, max: 19999 },
  { id: '20000-plus', label: '₹20,000+', min: 20000, max: null },
]

export const DISCOUNT_FILTERS = [
  { id: '30', label: '30%+ Off', min: 30 },
  { id: '50', label: '50%+ Off', min: 50 },
  { id: '60', label: '60%+ Off', min: 60 },
]

export const SORT_OPTIONS = [
  { id: 'best', label: 'Best Match' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'discount', label: 'Highest Discount' },
  { id: 'rating', label: 'Top Customer Rated' },
  { id: 'deal-score', label: 'Best Deal Score' },
] as const

export type SortId = (typeof SORT_OPTIONS)[number]['id']

export const HOME_SECTIONS: { id: string; title: string; subtitle: string; categories: Category[]; href: string }[] = [
  {
    id: 'mobiles',
    title: 'Mobiles',
    subtitle: 'Flagship killers & 5G favourites',
    categories: ['Mobiles'],
    href: '/search?cat=Mobiles',
  },
  {
    id: 'electronics',
    title: 'Electronics',
    subtitle: 'Audio, wearables & laptops',
    categories: ['Electronics'],
    href: '/search?cat=Electronics',
  },
  {
    id: 'fashion',
    title: 'Fashion',
    subtitle: 'Fresh drops for men, women & kids',
    categories: ['Fashion'],
    href: '/search?cat=Fashion',
  },
  {
    id: 'beauty',
    title: 'Beauty',
    subtitle: 'Glow-up steals from top brands',
    categories: ['Beauty'],
    href: '/search?cat=Beauty',
  },
  {
    id: 'home',
    title: 'Home & Kitchen',
    subtitle: 'Smart picks for every Indian home',
    categories: ['Home & Kitchen'],
    href: '/search?cat=Home%20%26%20Kitchen',
  },
]

export const DEFAULT_SOCIALS: SocialLink[] = [
  { name: 'Facebook', href: 'https://facebook.com/buykart', icon: '/social/facebook.svg' },
  { name: 'Instagram', href: 'https://instagram.com/buykart', icon: '/social/instagram.svg' },
  { name: 'Telegram', href: 'https://t.me/buykart', icon: '/social/telegram.svg' },
  { name: 'X', href: 'https://x.com/buykart', icon: '/social/x.svg' },
  { name: 'LinkedIn', href: 'https://linkedin.com/company/buykart', icon: '/social/linkedin.svg' },
  { name: 'YouTube', href: 'https://youtube.com/@buykart', icon: '/social/youtube.svg' },
]

export const DEFAULT_SETTINGS: AppSettings = {
  appName: 'Buykart',
  logoUrl: '/icons/splash-logo.png',
  tagline: 'Compare Smarter, Save Bigger!',
  minOrderForCashback: 1000,
  userCashbackPercentage: 40,
  minWithdrawalAmount: 250,
  socials: DEFAULT_SOCIALS,
}

export const DEFAULT_CASHBACK_SETTINGS: CashbackSettings = {
  userCashbackPercentage: 40,
  minOrderForCashback: 1000,
  minWithdrawalAmount: 250,
}

export const FAQS = [
  {
    q: 'How does Buykart cashback work?',
    a: "Pick a product, compare prices across every shopping app and tap Buy Now on the store you like. Earn 40% of Buykart's affiliate commission as real cashback on eligible orders of ₹1,000+. Example: On a ₹5,000 order where Buykart earns ₹250 store commission, you get 40% (₹100) real cashback in your wallet once the store confirms your order.",
  },
  {
    q: 'Is Buykart free to use?',
    a: 'Yes, completely free. You never pay a fee to compare prices, set alerts or earn cashback.',
  },
  {
    q: 'When is my cashback confirmed?',
    a: 'Clicking Buy Now adds your estimated cashback as “Pending” with an order reference. Ten days after the click it confirms automatically and moves to “Available” — then you can withdraw it to UPI once you cross the minimum.',
  },
  {
    q: 'How do I withdraw my cashback?',
    a: 'Withdrawals unlock once your available cashback reaches the minimum withdrawal amount shown in your wallet. You can then request a UPI transfer right from your profile.',
  },
  {
    q: 'Are the prices always accurate?',
    a: 'Prices change frequently on shopping apps. We refresh them throughout the day, but always confirm the final price on the store page before paying.',
  },
]

export const STORE_GUIDE: { store: StoreId; note: string }[] = [
  { store: 'amazon', note: 'Wide selection & fast Prime delivery' },
  { store: 'flipkart', note: 'Great bank offers & Big Billion steals' },
  { store: 'myntra', note: 'Fashion & beauty at brand prices' },
  { store: 'meesho', note: 'Lowest prices on everyday fashion' },
  { store: 'ajio', note: 'Trend-first labels & Luxe deals' },
  { store: 'shopsy', note: 'Budget finds with quick delivery' },
  { store: 'croma', note: 'Electronics with trusted warranty' },
  { store: 'tatacliq', note: 'Premium brands & NeuCoins rewards' },
  { store: 'nykaa', note: 'Beauty exclusives & combo offers' },
  { store: 'mamaearth', note: 'Direct-from-brand offers' },
  { store: 'shyaway', note: 'Curated ethnic & western wear' },
  { store: 'boat', note: 'Audio gear with brand warranty' },
]

export function storeNote(store: StoreId) {
  return STORE_GUIDE.find((entry) => entry.store === store)?.note ?? STORES[store].name
}
