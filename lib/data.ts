import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { getSupabaseServerClient } from './supabase/server'
import { TABLES } from './supabase/config'
import { buildProductFromSupabaseRow, type StorePriceRow } from './catalog'
import {
  DEFAULT_CASHBACK_SETTINGS,
  DEFAULT_SETTINGS,
  DEFAULT_SOCIALS,
  HERO_BANNERS,
  SECTION_PROMOS,
} from './content'
import type { AppSettings, CashbackSettings, HeroBanner, PartnerStore, Product, PromoBanner } from './types'

function asString(value: unknown, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function asPositiveNumber(value: unknown, fallback: number) {
  const num = Number(value)
  return Number.isFinite(num) && num > 0 ? num : fallback
}

function isMeaningfulTitle(value: unknown) {
  if (typeof value !== 'string') return false
  const title = value.trim()
  return title.length > 1 && title !== '.' && !/^untitled/i.test(title)
}

function isWebUrl(value: string) {
  return /^https?:\/\//i.test(value)
}

function dedupeById(products: Product[]) {
  const seenIds = new Set<string>()
  const out: Product[] = []
  for (const product of products) {
    if (seenIds.has(product.id)) continue
    seenIds.add(product.id)
    out.push(product)
  }
  return out
}

/** Live app_settings row from Supabase, with sensible defaults if unavailable. */
const fetchAppSettings = unstable_cache(
  async (): Promise<AppSettings> => {
  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase
      .from(TABLES.settings)
      .select('*')
      .order('id', { ascending: true })
      .limit(1)

    if (error || !data || data.length === 0) return DEFAULT_SETTINGS

    const row = data[0] as Record<string, unknown>
    const socialUrls: Record<string, string> = {
      Facebook: asString(row.facebook_url),
      Instagram: asString(row.instagram_url),
      Telegram: asString(row.telegram_url),
      X: asString(row.twitter_url),
      LinkedIn: asString(row.linkedin_url),
      YouTube: asString(row.youtube_url),
    }
    // Only networks the Admin Panel has a URL for are shown — each icon opens exactly that URL.
    const socials = DEFAULT_SOCIALS.filter((social) => isWebUrl(socialUrls[social.name] ?? '')).map((social) => ({
      ...social,
      href: socialUrls[social.name],
    }))

    return {
      appName: asString(row.app_name, DEFAULT_SETTINGS.appName),
      logoUrl: asString(row.app_logo_url) || asString(row.logo_url, DEFAULT_SETTINGS.logoUrl),
      tagline: asString(row.app_tagline) || asString(row.tagline, DEFAULT_SETTINGS.tagline),
      minOrderForCashback: asPositiveNumber(row.min_order_for_cashback, DEFAULT_SETTINGS.minOrderForCashback),
      userCashbackPercentage: asPositiveNumber(row.user_cashback_percentage, DEFAULT_SETTINGS.userCashbackPercentage),
      minWithdrawalAmount: asPositiveNumber(row.min_withdrawal_amount, DEFAULT_SETTINGS.minWithdrawalAmount),
      socials,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
  },
  ['buykart:app-settings'],
  { revalidate: 30, tags: ['buykart:settings'] },
)

export const getAppSettings = cache(fetchAppSettings)

function toCashbackSettings(row: Record<string, unknown>): CashbackSettings {
  return {
    userCashbackPercentage: asPositiveNumber(
      row.commission_share_percent ?? row.user_cashback_percentage,
      DEFAULT_CASHBACK_SETTINGS.userCashbackPercentage,
    ),
    minOrderForCashback: asPositiveNumber(
      row.min_order_for_cashback,
      DEFAULT_CASHBACK_SETTINGS.minOrderForCashback,
    ),
    minWithdrawalAmount: asPositiveNumber(
      row.min_withdrawal_amount,
      DEFAULT_CASHBACK_SETTINGS.minWithdrawalAmount,
    ),
  }
}

/**
 * Live cashback configuration (40% rule + minimums). The dedicated
 * `cashback_settings` table wins when present; projects that keep the same
 * fields on `app_settings` are read from there instead.
 */
const fetchCashbackSettings = unstable_cache(
  async (): Promise<CashbackSettings> => {
    try {
      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase
        .from(TABLES.cashbackSettings)
        .select('*')
        .order('id', { ascending: true })
        .limit(1)
      if (!error && data && data.length > 0) return toCashbackSettings(data[0] as Record<string, unknown>)

      const { data: settingsRows, error: settingsError } = await supabase
        .from(TABLES.settings)
        .select('*')
        .order('id', { ascending: true })
        .limit(1)
      if (settingsError || !settingsRows || settingsRows.length === 0) return DEFAULT_CASHBACK_SETTINGS

      return toCashbackSettings(settingsRows[0] as Record<string, unknown>)
    } catch {
      return DEFAULT_CASHBACK_SETTINGS
    }
  },
  ['buykart:cashback-settings'],
  { revalidate: 300, tags: ['buykart:cashback'] },
)

export const getCashbackSettings = cache(fetchCashbackSettings)

/**
 * Products come strictly from the Supabase `products` table, with store
 * comparison offers from `product_store_prices`. No demo or local catalog
 * items are ever added — rows with an empty title or price <= 0 are dropped.
 */
const fetchSupabaseProducts = unstable_cache(
  async (): Promise<Product[]> => {
    try {
      const supabase = getSupabaseServerClient()
      const [productsResult, pricesResult] = await Promise.all([
        supabase.from(TABLES.products).select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from(TABLES.prices).select('*').limit(2000),
      ])

      if (productsResult.error || !productsResult.data) return []
      const rows = (productsResult.data as Record<string, unknown>[]).filter((row) => row.is_active !== false)

      const pricesByProduct = new Map<string, StorePriceRow[]>()
      if (!pricesResult.error && pricesResult.data) {
        for (const priceRow of pricesResult.data as StorePriceRow[]) {
          const productId = typeof priceRow.product_id === 'string' ? priceRow.product_id : ''
          if (!productId) continue
          const list = pricesByProduct.get(productId)
          if (list) list.push(priceRow)
          else pricesByProduct.set(productId, [priceRow])
        }
      }

      return dedupeById(
        rows
          .map((row) => buildProductFromSupabaseRow(row, pricesByProduct.get(String(row.id)) ?? []))
          .filter((product): product is Product => product !== null),
      )
    } catch {
      return []
    }
  },
  ['buykart:supabase-products'],
  { revalidate: 300, tags: ['buykart:products'] },
)

export const getSupabaseProducts = cache(fetchSupabaseProducts)

/** Product feed for the app: 100% live Supabase `products` rows. */
export const getProducts = cache(async (): Promise<Product[]> => getSupabaseProducts())

export const getProduct = cache(async (idOrSlug: string): Promise<Product | null> => {
  const decoded = decodeURIComponent(idOrSlug)
  const products = await getProducts()
  return (
    products.find((product) => product.id === decoded) ??
    products.find((product) => product.id === idOrSlug) ??
    products.find((product) => product.title.toLowerCase() === decoded.toLowerCase()) ??
    null
  )
})

const SECTION_KEYS = ['mobiles', 'electronics', 'fashion', 'beauty', 'home'] as const

function sectionKeyFor(...labels: string[]) {
  const value = labels.join(' ').toLowerCase()
  if (!value.trim()) return null
  if (value.includes('home') || value.includes('kitchen')) return 'home'
  return SECTION_KEYS.find((key) => value.includes(key)) ?? null
}

function firstImage(raw: Record<string, unknown>) {
  for (const key of ['image_url', 'banner_url', 'image', 'photo_url', 'url']) {
    const value = asString(raw[key])
    if (isWebUrl(value)) return value
  }
  return ''
}

/**
 * Banners in every slot: curated Buykart defaults fill each slot, and active
 * rows from Supabase `banners` (Admin Panel) override them. An Admin row for a
 * category slot replaces that slot's artwork/title/link; hero rows replace the
 * hero set; "deal"/"hot" rows replace the Hot Deals banner.
 */
const fetchBanners = unstable_cache(
  async (): Promise<{ hero: HeroBanner[]; promos: Record<string, PromoBanner>; deals: PromoBanner[] }> => {
  const adminHero: HeroBanner[] = []
  const deals: PromoBanner[] = []
  const promos: Record<string, PromoBanner> = { ...SECTION_PROMOS }

  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.from(TABLES.banners).select('*').eq('is_active', true)

    if (!error && data) {
      const rows = (data as Record<string, unknown>[]).slice().sort((a, b) => {
        const orderA = Number(a.sort_order ?? a.display_order ?? a.position)
        const orderB = Number(b.sort_order ?? b.display_order ?? b.position)
        return (Number.isFinite(orderA) ? orderA : 0) - (Number.isFinite(orderB) ? orderB : 0)
      })

      for (const raw of rows) {
        const image = firstImage(raw)
        const named = isMeaningfulTitle(raw.title)
        if (!image && !named) continue

        const title = named ? asString(raw.title) : ''
        const subtitle = asString(raw.subtitle) || asString(raw.description)
        const rawLink = asString(raw.link_url) || asString(raw.target_link) || asString(raw.redirect_url)
        const href = rawLink.startsWith('/') || isWebUrl(rawLink) ? rawLink : ''
        const type = asString(raw.banner_type).toLowerCase()
        const placement = asString(raw.placement) + ' ' + asString(raw.position_name)
        const categoryKey = sectionKeyFor(asString(raw.category_name), placement, type)
        const id = `sb-banner-${asString(raw.id, String(adminHero.length + deals.length))}`
        const isHot = type.includes('hot') || placement.toLowerCase().includes('hot')

        if (type.includes('deal') || placement.toLowerCase().includes('deal') || isHot) {
          const base = SECTION_PROMOS.hot
          const promo: PromoBanner = {
            ...base,
            id,
            title: title || base.title,
            subtitle: subtitle || base.subtitle,
            href: href || base.href,
            image: image || undefined,
            source: 'supabase',
          }
          if (isHot && !type.includes('deal')) promos.hot = promo
          else deals.push(promo)
          continue
        }

        if (categoryKey) {
          const base = SECTION_PROMOS[categoryKey]
          if (!base) continue
          promos[categoryKey] = {
            ...base,
            id,
            title: title || base.title,
            subtitle: subtitle || base.subtitle,
            href: href || base.href,
            image: image || undefined,
            source: 'supabase',
          }
          continue
        }

        if (!image) continue
        adminHero.push({
          id,
          title: title || 'Buykart Mega Sale',
          subtitle: subtitle || 'Handpicked offers across your favourite shopping apps — compare, save and earn cashback.',
          badge: 'Buykart Exclusive',
          cta: 'Shop Now',
          image,
          href: href || '/deals',
          source: 'supabase',
        })
      }
    }
  } catch {
    // Curated banners stay in place when Supabase is unreachable.
  }

  return { hero: adminHero.length > 0 ? adminHero : HERO_BANNERS, promos, deals }
  },
  ['buykart:banners'],
  { revalidate: 30, tags: ['buykart:banners'] },
)

export const getBanners = cache(fetchBanners)

/** Active partner stores from Supabase `partner_stores` (Smart Cashback Vault). */
const fetchPartnerStores = unstable_cache(
  async (): Promise<PartnerStore[]> => {
    try {
      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase.from(TABLES.partnerStores).select('*').eq('is_active', true)
      if (error || !data) return []

      return (data as Record<string, unknown>[])
        .map((row, index): PartnerStore | null => {
          const name = asString(row.name) || asString(row.store_name)
          const affiliateUrl = asString(row.affiliate_url) || asString(row.link_url) || asString(row.url)
          if (!name || !isWebUrl(affiliateUrl)) return null
          const rate = row.cashback_rate ?? row.cashback_percent ?? row.cashback_percentage
          const rateNumber = Number(rate)
          const cashbackText =
            asString(row.cashback_text) ||
            (Number.isFinite(rateNumber) && rateNumber > 0 ? `Up to ${rateNumber}% Cashback` : 'Extra Cashback')
          return {
            id: asString(row.id, `store-${index}`),
            name,
            logoUrl: asString(row.logo_url) || asString(row.image_url),
            affiliateUrl,
            cashbackText,
            bgColor: asString(row.bg_color, '#0F172A'),
          }
        })
        .filter((store): store is PartnerStore => store !== null)
    } catch {
      return []
    }
  },
  ['buykart:partner-stores'],
  { revalidate: 300, tags: ['buykart:partner-stores'] },
)

export const getPartnerStores = cache(fetchPartnerStores)
