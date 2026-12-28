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
      logoUrl: asString(row.logo_url, DEFAULT_SETTINGS.logoUrl),
      tagline: asString(row.tagline, asString(row.app_tagline, DEFAULT_SETTINGS.tagline)),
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
  { revalidate: 300, tags: ['buykart:settings'] },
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

function sectionKeyFor(categoryName: string) {
  const value = categoryName.trim().toLowerCase()
  if (!value) return null
  if (value.includes('home') || value.includes('kitchen')) return 'home'
  return Object.keys(SECTION_PROMOS).find((key) => key !== 'hot' && value.includes(key)) ?? null
}

/**
 * Active banners from Supabase `banners`. Admin rows often keep a placeholder title
 * like "." — those rows still supply the artwork, so they fall back to Buykart copy
 * instead of being dropped or rendered untitled.
 */
const fetchBanners = unstable_cache(
  async (): Promise<{ hero: HeroBanner[]; promos: Record<string, PromoBanner>; deals: PromoBanner[] }> => {
  const hero: HeroBanner[] = []
  const deals: PromoBanner[] = []
  const promos: Record<string, PromoBanner> = { ...SECTION_PROMOS }

  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.from(TABLES.banners).select('*').eq('is_active', true)

    if (!error && data) {
      for (const raw of data as Record<string, unknown>[]) {
        const title = asString(raw.title)
        const image = asString(raw.image_url)
        const rawLink = asString(raw.link_url) || asString(raw.target_link)
        const type = asString(raw.banner_type).toLowerCase()
        const categoryKey = sectionKeyFor(asString(raw.category_name) || asString(raw.placement))

        const href = rawLink.startsWith('/') || isWebUrl(rawLink) ? rawLink : ''

        if (type.includes('deal')) {
          const base = SECTION_PROMOS.hot
          deals.push({
            ...base,
            id: `sb-banner-${asString(raw.id, String(deals.length))}`,
            title: isMeaningfulTitle(title) ? title : base.title,
            href: href || '/deals',
            image: isWebUrl(image) ? image : undefined,
            source: 'supabase',
          })
          continue
        }

        if (type.includes('category') || categoryKey) {
          if (!categoryKey) continue
          const fallback = SECTION_PROMOS[categoryKey]
          promos[categoryKey] = {
            ...fallback,
            id: `sb-banner-${asString(raw.id, categoryKey)}`,
            title: isMeaningfulTitle(title) ? title : fallback.title,
            href: href || fallback.href,
            image: isWebUrl(image) ? image : undefined,
            source: 'supabase',
          }
          continue
        }

        if (!isWebUrl(image)) continue
        const named = isMeaningfulTitle(title)
        hero.push({
          id: `sb-banner-${asString(raw.id, String(hero.length))}`,
          title: named ? title : 'Buykart Mega Sale',
          subtitle: named
            ? 'Handpicked offer live on Buykart right now.'
            : 'Handpicked offers across your favourite shopping apps — compare, save and earn cashback.',
          badge: 'Buykart Exclusive',
          cta: 'Shop Now',
          image,
          href: rawLink.startsWith('/') || isWebUrl(rawLink) ? rawLink : '/deals',
          source: 'supabase',
        })
      }
    }
  } catch {
    // Fall through to curated banners when Supabase is unreachable.
  }

  return {
    hero: hero.length > 0 ? hero : HERO_BANNERS,
    promos,
    deals,
  }
  },
  ['buykart:banners'],
  { revalidate: 300, tags: ['buykart:banners'] },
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
