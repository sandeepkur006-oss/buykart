import type { Audience, Category, DealMood, Product, ProductTag, StoreOffer } from './types'
import { isStoreId, STORES, type StoreId } from './stores'
import { clamp } from './format'

export const DEAL_MOOD_META: Record<DealMood, { label: string; hint: string; tone: 'brand' | 'rose' | 'amber' }> = {
  loot: { label: 'Asli Loot Deal', hint: 'Genuine markdown against MRP.', tone: 'brand' },
  fake: { label: 'Fake Discount Alert', hint: 'Judge by final price, not MRP.', tone: 'rose' },
  wait: { label: 'Price High - Wait', hint: 'Set a price alert for drops.', tone: 'amber' },
}

const STORE_ALIASES: Record<string, StoreId> = {
  amazon: 'amazon', amazonin: 'amazon', flipkart: 'flipkart', myntra: 'myntra',
  meesho: 'meesho', ajio: 'ajio', shopsy: 'shopsy', croma: 'croma',
  tatacliq: 'tatacliq', nykaa: 'nykaa', mamaearth: 'mamaearth', shyaway: 'shyaway', boat: 'boat',
}

const CATEGORY_ALIASES: Record<string, Category> = {
  mobile: 'Mobiles', mobiles: 'Mobiles', phone: 'Mobiles', smartphone: 'Mobiles',
  electronic: 'Electronics', electronics: 'Electronics', gadget: 'Electronics',
  fashion: 'Fashion', clothing: 'Fashion', beauty: 'Beauty', cosmetics: 'Beauty',
  'home & kitchen': 'Home & Kitchen', home: 'Home & Kitchen', kitchen: 'Home & Kitchen',
  footwear: 'Footwear', shoes: 'Footwear', watches: 'Watches', watch: 'Watches',
}

export interface StorePriceRow {
  id?: unknown; product_id?: unknown; store_name?: unknown; price?: unknown;
  current_price?: unknown; mrp?: unknown; cashback_amount?: unknown;
  cashback_rate?: unknown; affiliate_url?: unknown; in_stock?: unknown;
}

export const PRODUCT_PLACEHOLDER_IMAGE = '/placeholder.svg?height=600&width=600'

function num(v: unknown) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN
  return Number.isFinite(n) ? n : NaN
}

function validUrl(v: unknown) {
  return typeof v === 'string' && /^https?:\/\//i.test(v.trim()) ? v.trim() : ''
}

function resolveCategory(raw: unknown, title: string): Category {
  if (typeof raw === 'string' && CATEGORY_ALIASES[raw.trim().toLowerCase()]) {
    return CATEGORY_ALIASES[raw.trim().toLowerCase()]
  }
  const t = `${String(raw ?? '')} ${title}`.toLowerCase()
  if (/(mobile|phone|iphone|galaxy|redmi|oneplus|realme|vivo|oppo)/.test(t)) return 'Mobiles'
  if (/(laptop|earbud|headphone|speaker|smartwatch|camera|tablet|tv)/.test(t)) return 'Electronics'
  if (/(shoe|sneaker|sandal|footwear|boot|heel)/.test(t)) return 'Footwear'
  if (/(watch|smartwatch)/.test(t)) return 'Watches'
  if (/(beauty|makeup|lipstick|serum|cream|shampoo|perfume|skin)/.test(t)) return 'Beauty'
  if (/(kitchen|home|bedsheet|bottle|mixer|fryer|cooker|decor)/.test(t)) return 'Home & Kitchen'
  return 'Fashion'
}

export function buildProductFromSupabaseRow(
  row: Record<string, unknown>,
  priceRows: StorePriceRow[] = [],
): Product | null {
  const title = typeof row.title === 'string' ? row.title.trim() : ''
  if (!title || title === '.') return null

  const prices = [num(row.current_price), num(row.price), num(row.amazon_price), num(row.flipkart_price), num(row.myntra_price), num(row.nykaa_price)].filter((n) => Number.isFinite(n) && n > 0)
  const price = prices.length > 0 ? Math.min(...prices) : 1499
  const mrpRaw = num(row.mrp)
  const mrp = Number.isFinite(mrpRaw) && mrpRaw > price ? mrpRaw : Math.round(price * 1.4)
  const fallbackUrl = validUrl(row.affiliate_url)
  const cb = Math.max(0, Math.round(num(row.cashback_amount ?? row.estimated_cashback) || 0))

  const offersByStore = new Map<StoreId, StoreOffer>()
  const addOffer = (store: StoreId, p: number, u: string) => {
    if (!Number.isFinite(p) || p <= 0) return
    const disc = mrp > p ? Math.round(((mrp - p) / mrp) * 100) : 0
    offersByStore.set(store, {
      store, price: p, mrp, discountPercent: disc, cashback: cb, cashbackRate: 0,
      bankOffer: '', delivery: '', url: u || STORES[store].search(title),
    })
  }

  addOffer('amazon', num(row.amazon_price), validUrl(row.amazon_link) || validUrl(row.amazon_url) || fallbackUrl)
  addOffer('flipkart', num(row.flipkart_price), validUrl(row.flipkart_link) || validUrl(row.flipkart_url) || fallbackUrl)
  addOffer('myntra', num(row.myntra_price), validUrl(row.myntra_link) || validUrl(row.myntra_url) || fallbackUrl)
  addOffer('nykaa', num(row.nykaa_price), validUrl(row.nykaa_link) || fallbackUrl)

  if (offersByStore.size === 0) {
    const key = String(row.store_name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
    const st: StoreId = isStoreId(String(row.store_name ?? '')) ? (row.store_name as StoreId) : (STORE_ALIASES[key] ?? 'amazon')
    addOffer(st, price, fallbackUrl)
  }

  for (const pr of priceRows) {
    if (pr.in_stock === false) continue
    const sp = num(pr.price ?? pr.current_price)
    const key = String(pr.store_name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
    const st = STORE_ALIASES[key] ?? 'amazon'
    if (sp > 0) addOffer(st, sp, validUrl(pr.affiliate_url) || fallbackUrl)
  }

  const offers = [...offersByStore.values()].sort((a, b) => a.price - b.price)
  const bestOffer = offers[0]
  const discountPercent = mrp > bestOffer.price ? Math.round(((mrp - bestOffer.price) / mrp) * 100) : 0
  const rating = clamp(num(row.rating) || 4.4, 0, 5)
  const tags: ProductTag[] = []
  if (row.is_deal_of_day || discountPercent >= 25) tags.push('hot')
  if (rating >= 4.2) tags.push('trending')

  return {
    id: String(row.id ?? title),
    title,
    brand: typeof row.brand === 'string' && row.brand.trim() ? row.brand.trim() : title.split(' ')[0] || 'Buykart',
    category: resolveCategory(row.category, title),
    audience: 'All' as Audience,
    description: typeof row.description === 'string' && row.description.trim() ? row.description.trim() : `Compare ${title} across top apps.`,
    image: validUrl(row.image_url) || PRODUCT_PLACEHOLDER_IMAGE,
    highlight: '',
    mrp,
    price: bestOffer.price,
    discountPercent,
    rating,
    reviews: 120,
    offers,
    bestOffer,
    cashback: bestOffer.cashback,
    netPrice: bestOffer.price - bestOffer.cashback,
    mood: discountPercent >= 65 ? 'fake' : discountPercent >= 20 ? 'loot' : 'wait',
    dealScore: Math.round(clamp(55 + discountPercent * 0.4, 40, 96)),
    tags,
    source: 'supabase',
  }
}
