import type { Audience, Category, DealMood, Product, ProductTag, StoreOffer } from './types'
import { isStoreId, STORES, type StoreId } from './stores'
import { clamp } from './format'

export const DEAL_MOOD_META: Record<DealMood, { label: string; hint: string; tone: 'brand' | 'rose' | 'amber' }> = {
  loot: {
    label: 'Asli Loot Deal',
    hint: 'The listed price is a genuine markdown against MRP — a real saving worth grabbing.',
    tone: 'brand',
  },
  fake: {
    label: 'Fake Discount Alert',
    hint: 'The MRP looks inflated. Judge this deal by the final price, not the crossed-out number.',
    tone: 'rose',
  },
  wait: {
    label: 'Price High - Wait',
    hint: 'The discount is small right now. Set a price alert and we will ping you when it drops.',
    tone: 'amber',
  },
}

const STORE_ALIASES: Record<string, StoreId> = {
  amazon: 'amazon',
  amazonin: 'amazon',
  amazonindia: 'amazon',
  flipkart: 'flipkart',
  myntra: 'myntra',
  meesho: 'meesho',
  ajio: 'ajio',
  shopsy: 'shopsy',
  croma: 'croma',
  tatacliq: 'tatacliq',
  tata: 'tatacliq',
  nykaa: 'nykaa',
  mamaearth: 'mamaearth',
  shyaway: 'shyaway',
  boat: 'boat',
  boatlifestyle: 'boat',
}

const STORE_HOST_PATTERNS: [RegExp, StoreId][] = [
  [/(^|\.)amazon\./i, 'amazon'],
  [/(^|\.)flipkart\./i, 'flipkart'],
  [/(^|\.)myntra\./i, 'myntra'],
  [/(^|\.)meesho\./i, 'meesho'],
  [/(^|\.)ajio\./i, 'ajio'],
  [/(^|\.)shopsy\./i, 'shopsy'],
  [/(^|\.)croma\./i, 'croma'],
  [/(^|\.)tatacliq\./i, 'tatacliq'],
  [/(^|\.)nykaa\./i, 'nykaa'],
  [/(^|\.)mamaearth\./i, 'mamaearth'],
  [/(^|\.)shyaway\./i, 'shyaway'],
  [/(^|\.)boat-lifestyle\./i, 'boat'],
]

const CATEGORY_ALIASES: Record<string, Category> = {
  mobile: 'Mobiles',
  mobiles: 'Mobiles',
  phone: 'Mobiles',
  phones: 'Mobiles',
  smartphone: 'Mobiles',
  smartphones: 'Mobiles',
  electronic: 'Electronics',
  electronics: 'Electronics',
  gadget: 'Electronics',
  gadgets: 'Electronics',
  fashion: 'Fashion',
  clothing: 'Fashion',
  apparel: 'Fashion',
  beauty: 'Beauty',
  cosmetics: 'Beauty',
  'home & kitchen': 'Home & Kitchen',
  'home and kitchen': 'Home & Kitchen',
  home: 'Home & Kitchen',
  kitchen: 'Home & Kitchen',
  footwear: 'Footwear',
  shoes: 'Footwear',
  watches: 'Watches',
  watch: 'Watches',
}

const VALID_CATEGORIES = new Set<string>(Object.values(CATEGORY_ALIASES))
const VALID_AUDIENCES = new Set<Audience>(['All', 'Men', 'Women', 'Kids', 'Baby'])
const VALID_TAGS = new Set<ProductTag>(['hot', 'trending', 'premium'])

/** A row from Supabase `product_store_prices`. */
export interface StorePriceRow {
  id?: unknown
  product_id?: unknown
  store_name?: unknown
  price?: unknown
  current_price?: unknown
  mrp?: unknown
  cashback_amount?: unknown
  cashback_rate?: unknown
  estimated_cashback?: unknown
  affiliate_url?: unknown
  in_stock?: unknown
}

export const PRODUCT_PLACEHOLDER_IMAGE = '/placeholder.svg?height=600&width=600'

function num(value: unknown) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : NaN
  }
  return NaN
}

function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function inferCategory(text: string): Category {
  const value = text.toLowerCase()
  if (/(mobile|phone|smartphone|iphone|galaxy|redmi|oneplus|realme|poco|vivo|oppo)/.test(value)) return 'Mobiles'
  if (/(laptop|earbud|headphone|speaker|smartwatch|camera|tablet|tv|television|charger|power bank|console)/.test(value)) return 'Electronics'
  if (/(shoe|sneaker|sandal|footwear|boot|heel|flip[- ]?flop)/.test(value)) return 'Footwear'
  if (/(watch|smartwatch)/.test(value)) return 'Watches'
  if (/(beauty|makeup|lipstick|serum|face wash|cream|shampoo|perfume|fragrance|cosmetic|skin|hair)/.test(value)) return 'Beauty'
  if (/(kitchen|home|bedsheet|bottle|mixer|air fryer|fryer|cooker|pillow|mattress|curtain|sofa|decor)/.test(value)) return 'Home & Kitchen'
  return 'Fashion'
}

function resolveCategory(raw: unknown, title: string): Category {
  if (typeof raw === 'string') {
    const alias = CATEGORY_ALIASES[raw.trim().toLowerCase()]
    if (alias) return alias
  }
  return inferCategory(`${String(raw ?? '')} ${title}`)
}

function resolveAudience(raw: unknown): Audience {
  if (typeof raw !== 'string') return 'All'
  const value = raw.trim()
  if (VALID_AUDIENCES.has(value as Audience)) return value as Audience
  const lower = value.toLowerCase()
  if (lower.startsWith('men') || lower.includes('gent')) return 'Men'
  if (lower.startsWith('women') || lower.includes('ladies')) return 'Women'
  if (lower.includes('kid') || lower.includes('boy') || lower.includes('girl')) return 'Kids'
  if (lower.includes('baby') || lower.includes('infant')) return 'Baby'
  return 'All'
}

function resolveStoreName(raw: unknown): StoreId | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (isStoreId(trimmed)) return trimmed
  const compact = trimmed.toLowerCase().replace(/[^a-z0-9]/g, '')
  return STORE_ALIASES[compact] ?? null
}

function resolveStoreFromUrl(raw: unknown): StoreId | null {
  if (typeof raw !== 'string' || !/^https?:\/\//i.test(raw.trim())) return null
  try {
    const host = new URL(raw.trim()).hostname
    return STORE_HOST_PATTERNS.find(([pattern]) => pattern.test(host))?.[1] ?? null
  } catch {
    return null
  }
}

function validHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const value = raw.trim()
  return /^https?:\/\//i.test(value) ? value : ''
}

function computeCashback(
  price: number,
  estimatedCashback: number,
  cashbackAmount: number,
  cashbackRate: number,
) {
  if (Number.isFinite(estimatedCashback) && estimatedCashback > 0) return Math.round(estimatedCashback)
  if (Number.isFinite(cashbackAmount) && cashbackAmount > 0) return Math.round(cashbackAmount)
  if (Number.isFinite(cashbackRate) && cashbackRate > 0) return Math.round((price * cashbackRate) / 100)
  return 0
}

function normalizeTags(raw: unknown, price: number, discountPercent: number, rating: number): ProductTag[] {
  const tags: ProductTag[] = []
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item !== 'string') continue
      const tag = item.trim().toLowerCase() as ProductTag
      if (VALID_TAGS.has(tag) && !tags.includes(tag)) tags.push(tag)
    }
  }
  if (tags.length === 0) {
    if (discountPercent >= 30) tags.push('hot')
    if (rating >= 4.3) tags.push('trending')
    if (price >= 20000 && !tags.includes('premium')) tags.push('premium')
  }
  return tags
}

function buildOffer({
  store,
  price,
  mrp,
  estimatedCashback = NaN,
  cashbackAmount,
  cashbackRate,
  url,
  title,
}: {
  store: StoreId
  price: number
  mrp: number
  estimatedCashback?: number
  cashbackAmount: number
  cashbackRate: number
  url: string
  title: string
}): StoreOffer {
  const effectiveMrp = mrp > price ? mrp : price
  const discountPercent = effectiveMrp > 0 ? Math.round(((effectiveMrp - price) / effectiveMrp) * 100) : 0
  const cashback = computeCashback(price, estimatedCashback, cashbackAmount, cashbackRate)
  return {
    store,
    price,
    mrp: effectiveMrp,
    discountPercent,
    cashback,
    cashbackRate: Number.isFinite(cashbackRate) && cashbackRate > 0 ? Math.round(cashbackRate * 10) / 10 : 0,
    bankOffer: '',
    delivery: '',
    url: url || STORES[store].search(title),
  }
}

/**
 * Converts real Supabase rows into the app's Product shape.
 * Returns null for incomplete rows — empty titles and prices <= 0 are never shown.
 */
export function buildProductFromSupabaseRow(
  row: Record<string, unknown>,
  priceRows: StorePriceRow[] = [],
): Product | null {
  const title = typeof row.title === 'string' ? row.title.trim() : ''
  if (!title || title === '.' || /^untitled/i.test(title)) return null

  // Buykart's products table stores the selling price as `current_price`.
  const price = num(row.price ?? row.current_price)
  if (!Number.isFinite(price) || price <= 0) return null

  const mrpRaw = num(row.mrp)
  const mrp = Number.isFinite(mrpRaw) && mrpRaw > price ? mrpRaw : price
  const image = validHttpUrl(row.image_url) || (typeof row.image_url === 'string' && row.image_url.trim().startsWith('/') ? row.image_url.trim() : '')
  const id = typeof row.id === 'string' && row.id ? row.id : `sb-${hash(title)}`
  const ratingRaw = num(row.rating)
  const rating = Number.isFinite(ratingRaw) ? clamp(ratingRaw, 0, 5) : 0
  const reviewsRaw = num(row.reviews)
  const reviews = Number.isFinite(reviewsRaw) && reviewsRaw > 0 ? Math.round(reviewsRaw) : 0
  const brand =
    typeof row.brand === 'string' && row.brand.trim() ? row.brand.trim() : title.split(' ')[0] || 'Buykart'
  const category = resolveCategory(row.category, title)
  const audience = resolveAudience(row.audience)
  const description =
    typeof row.description === 'string' && row.description.trim().length > 12
      ? row.description.trim()
      : `Compare ${title} prices across top Indian shopping apps and earn extra Buykart cashback.`

  const baseUrl = validHttpUrl(row.affiliate_url)
  const baseStore =
    resolveStoreName(row.store_name) ?? resolveStoreFromUrl(baseUrl) ?? resolveStoreFromUrl(row.url) ?? 'amazon'

  const offersByStore = new Map<StoreId, StoreOffer>()
  offersByStore.set(
    baseStore,
    buildOffer({
      store: baseStore,
      price,
      mrp,
      estimatedCashback: num(row.estimated_cashback),
      cashbackAmount: num(row.cashback_amount),
      cashbackRate: num(row.cashback_rate),
      url: baseUrl,
      title,
    }),
  )

  for (const priceRow of priceRows) {
    if (priceRow.in_stock === false) continue
    const storePrice = num(priceRow.price ?? priceRow.current_price)
    if (!Number.isFinite(storePrice) || storePrice <= 0) continue
    const rowUrl = validHttpUrl(priceRow.affiliate_url)
    const store =
      resolveStoreName(priceRow.store_name) ??
      resolveStoreFromUrl(rowUrl) ??
      (priceRow.store_name ? 'amazon' : null)
    if (!store) continue
    const next = buildOffer({
      store,
      price: storePrice,
      mrp: num(priceRow.mrp) || mrp,
      estimatedCashback: num(priceRow.estimated_cashback),
      cashbackAmount: num(priceRow.cashback_amount),
      cashbackRate: num(priceRow.cashback_rate),
      url: rowUrl,
      title,
    })
    const existing = offersByStore.get(store)
    if (!existing || next.price < existing.price) offersByStore.set(store, next)
  }

  const offers = [...offersByStore.values()].sort((a, b) => a.price - b.price)
  const bestOffer = offers[0]
  const effectiveMrp = mrp > bestOffer.price ? mrp : bestOffer.price
  const discountPercent = effectiveMrp > 0 ? Math.round(((effectiveMrp - bestOffer.price) / effectiveMrp) * 100) : 0
  const mood: DealMood = discountPercent >= 65 ? 'fake' : discountPercent >= 20 ? 'loot' : 'wait'

  let dealScore =
    46 + Math.min(30, discountPercent * 0.45) + Math.max(0, (rating - 3.6) * 18) + (offers.length > 1 ? 6 : 0)
  if (bestOffer.cashback > 0) dealScore += Math.min(8, (bestOffer.cashback / bestOffer.price) * 200)
  if (mood === 'fake') dealScore = Math.min(dealScore - 8, 62)
  if (mood === 'wait') dealScore -= 6
  dealScore = Math.round(clamp(dealScore, 32, 98))

  return {
    id,
    title,
    brand,
    category,
    audience,
    description,
    image: image || PRODUCT_PLACEHOLDER_IMAGE,
    highlight: typeof row.highlight === 'string' ? row.highlight.trim() : '',
    mrp: effectiveMrp,
    price: bestOffer.price,
    discountPercent,
    rating,
    reviews,
    offers,
    bestOffer,
    cashback: bestOffer.cashback,
    estimatedCashback: bestOffer.cashback,
    netPrice: bestOffer.price - bestOffer.cashback,
    mood,
    dealScore,
    tags: normalizeTags(row.tags, bestOffer.price, discountPercent, rating),
    source: 'supabase',
  }
}
