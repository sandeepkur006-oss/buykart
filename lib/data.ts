import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { getSupabaseServerClient } from './supabase/server'
import { TABLES } from './supabase/config'
import { buildProductFromSupabaseRow, type StorePriceRow } from './catalog'
import { DEFAULT_CASHBACK_SETTINGS, DEFAULT_SETTINGS, HERO_BANNERS, SECTION_PROMOS } from './content'
import type {
  AdminNotification,
  AppSettings,
  CashbackSettings,
  HeroBanner,
  PartnerStore,
  Product,
  PromoBanner,
  PromoTheme,
  SocialLink,
} from './types'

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

function asAssetUrl(value: unknown) {
  const raw = asString(value)
  if (!raw) return ''
  if (isWebUrl(raw) || raw.startsWith('/')) return raw
  return ''
}

/** Accepts real logo files; rejects bare placeholder domains like "https://wikimedia.org". */
function asLogoUrl(value: unknown) {
  const raw = asAssetUrl(value)
  if (!raw) return ''
  if (raw.startsWith('data:image/') || raw.startsWith('/')) return raw
  try {
    const url = new URL(raw)
    if (url.pathname === '/' || url.pathname === '') return ''
    return raw
  } catch {
    return ''
  }
}

function asHref(value: unknown) {
  const raw = asString(value)
  if (!raw) return ''
  return raw.startsWith('/') || isWebUrl(raw) ? raw : ''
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

/** Shared mapping: reads both the new admin column names and legacy ones. */
function toCashbackSettings(row: Record<string, unknown>): CashbackSettings {
  return {
    userCashbackPercentage: asPositiveNumber(
      row.commission_share_percent ?? row.user_cashback_percentage,
      DEFAULT_CASHBACK_SETTINGS.userCashbackPercentage,
    ),
    minOrderForCashback: asPositiveNumber(
      row.min_order_amount ?? row.min_order_for_cashback,
      DEFAULT_CASHBACK_SETTINGS.minOrderForCashback,
    ),
    minWithdrawalAmount: asPositiveNumber(
      row.min_withdrawal_amount,
      DEFAULT_CASHBACK_SETTINGS.minWithdrawalAmount,
    ),
  }
}

const SOCIAL_FIELDS: { name: string; column: string; icon: string }[] = [
  { name: 'Facebook', column: 'facebook_url', icon: '/social/facebook.svg' },
  { name: 'Instagram', column: 'instagram_url', icon: '/social/instagram.svg' },
  { name: 'Telegram', column: 'telegram_url', icon: '/social/telegram.svg' },
  { name: 'X', column: 'twitter_url', icon: '/social/x.svg' },
  { name: 'LinkedIn', column: 'linkedin_url', icon: '/social/linkedin.svg' },
  { name: 'YouTube', column: 'youtube_url', icon: '/social/youtube.svg' },
]

function toSocials(row: Record<string, unknown>): SocialLink[] {
  return SOCIAL_FIELDS.flatMap((field) => {
    const href = asString(row[field.column])
    return isWebUrl(href) ? [{ name: field.name, href, icon: field.icon }] : []
  })
}

/** Live app_settings row from Supabase (id = 1). Only DB failure falls back to defaults. */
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
      const cashback = toCashbackSettings(row)
      const logoSrc = asAssetUrl(row.logo_url) || asAssetUrl(row.app_logo_url)
      // Accept a custom `tagline` from the Admin Panel, otherwise use the branding
      // `app_tagline` field (the live Admin Panel writes app_* branding columns).
      const legacyTagline = asString(row.tagline)
      const tagline =
        (legacyTagline && legacyTagline !== DEFAULT_SETTINGS.tagline ? legacyTagline : '') ||
        asString(row.app_tagline) ||
        legacyTagline ||
        DEFAULT_SETTINGS.tagline

      return {
        appName: asString(row.app_name, DEFAULT_SETTINGS.appName),
        logoUrl: logoSrc || DEFAULT_SETTINGS.logoUrl,
        tagline,
        minOrderForCashback: cashback.minOrderForCashback,
        userCashbackPercentage: cashback.userCashbackPercentage,
        minWithdrawalAmount: cashback.minWithdrawalAmount,
        socials: toSocials(row),
      }
    } catch {
      return DEFAULT_SETTINGS
    }
  },
  ['buykart:app-settings'],
  { revalidate: 300, tags: ['buykart:settings'] },
)

export const getAppSettings = cache(fetchAppSettings)

/**
 * Live cashback configuration from `cashback_settings` (falling back to the same
 * fields on `app_settings`). Supports both admin column names:
 * commission_share_percent / min_order_amount / min_withdrawal_amount.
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

/** Active partner stores for the Smart Cashback Vault (Admin Panel controlled). */
const fetchPartnerStores = unstable_cache(
  async (): Promise<PartnerStore[]> => {
    try {
      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase
        .from(TABLES.partnerStores)
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .limit(60)

      if (error || !data) return []

      return (data as Record<string, unknown>[])
        .filter((row) => row.is_active !== false)
        .flatMap((row, index): PartnerStore[] => {
          const name = asString(row.name)
          const affiliateUrl = asString(row.affiliate_url)
          if (!name || !(isWebUrl(affiliateUrl) || affiliateUrl.startsWith('/'))) return []
          const cashbackText = asString(row.cashback_text) || asString(row.badge_text) || 'Extra Cashback'
          return [
            {
              id: asString(row.id, `partner-${index}`),
              name,
              logoUrl: asLogoUrl(row.logo_url),
              cashbackText,
              affiliateUrl,
              bgColor: asString(row.bg_color),
              description: asString(row.description),
              displayOrder: Number.isFinite(Number(row.display_order)) ? Number(row.display_order) : index,
            },
          ]
        })
        .sort((a, b) => a.displayOrder - b.displayOrder)
    } catch {
      return []
    }
  },
  ['buykart:partner-stores'],
  { revalidate: 300, tags: ['buykart:partner-stores'] },
)

export const getPartnerStores = cache(fetchPartnerStores)

function sectionKeyFor(categoryName: string) {
  const value = categoryName.trim().toLowerCase()
  if (!value) return null
  if (value.includes('home') || value.includes('kitchen')) return 'home'
  return Object.keys(SECTION_PROMOS).find((key) => key !== 'hot' && value.includes(key)) ?? null
}

const PROMO_THEMES: PromoTheme[] = ['emerald', 'midnight', 'festive']

/**
 * Active banners from Supabase `banners` (is_active = true), shared by the Home
 * hero, Home category banners and Deals banners. Curated artwork/copy is only
 * used when the Admin Panel has not published any banner for that slot.
 */
const fetchBanners = unstable_cache(
  async (): Promise<{ hero: HeroBanner[]; promos: Record<string, PromoBanner>; deals: PromoBanner[] }> => {
    const hero: HeroBanner[] = []
    const promos: Record<string, PromoBanner> = { ...SECTION_PROMOS }
    const deals: PromoBanner[] = []

    try {
      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase
        .from(TABLES.banners)
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (!error && data) {
        for (const raw of data as Record<string, unknown>[]) {
          if (raw.is_active === false) continue
          const title = asString(raw.title)
          const image = asAssetUrl(raw.image_url)
          const rawLink = asString(raw.link_url) || asString(raw.target_link)
          const link = asHref(rawLink)
          const type = asString(raw.banner_type).toLowerCase()
          const placement = asString(raw.placement).toLowerCase()
          const categoryName = asString(raw.category_name)
          const label = `${type} ${placement} ${categoryName.toLowerCase()}`
          const categoryKey = sectionKeyFor(categoryName || placement || type)

          if (label.includes('deal')) {
            if (!image) continue
            deals.push({
              id: `sb-banner-${asString(raw.id, String(deals.length))}`,
              kicker: '',
              title: isMeaningfulTitle(title) ? title : '',
              highlight: '',
              subtitle: '',
              cta: '',
              href: link,
              theme: PROMO_THEMES[deals.length % PROMO_THEMES.length],
              offer: '',
              image,
              source: 'supabase',
            })
            continue
          }

          const isCategoryBanner =
            type.includes('category') ||
            placement.includes('category') ||
            placement.includes('section') ||
            Boolean(categoryName)
          if (isCategoryBanner || categoryKey) {
            if (!categoryKey) continue
            const fallback = SECTION_PROMOS[categoryKey]
            promos[categoryKey] = {
              ...fallback,
              id: `sb-banner-${asString(raw.id, categoryKey)}`,
              title: isMeaningfulTitle(title) ? title : fallback.title,
              href: link || fallback.href,
              image: image || undefined,
              source: 'supabase',
            }
            continue
          }

          if (!image) continue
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
            href: link || '/deals',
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

/**
 * Active Admin Panel announcements. Reads both `app_notifications` (live table)
 * and `notifications` (spec name) so either Admin Panel source appears.
 */
const fetchNotifications = unstable_cache(
  async (): Promise<AdminNotification[]> => {
    try {
      const supabase = getSupabaseServerClient()
      const read = async (table: string) => {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .order('created_at', { ascending: false })
          .limit(30)
        if (error || !data) return []
        return data as Record<string, unknown>[]
      }

      const rows = [...(await read(TABLES.notifications)), ...(await read(TABLES.notificationsFallback))]

      const seen = new Set<string>()
      return rows
        .filter((row) => row.is_active !== false)
        .flatMap((row, index): AdminNotification[] => {
          const title = asString(row.title)
          const message = asString(row.message) || asString(row.body) || asString(row.content)
          if (!title && !message) return []
          return [
            {
              id: asString(row.id, `notification-${index}`),
              title: title || 'Buykart Update',
              message,
              link: asHref(row.promo_link) || asHref(row.link_url) || asHref(row.action_url),
              createdAt: asString(row.created_at) || new Date().toISOString(),
            },
          ]
        })
        .filter((item) => {
          if (seen.has(item.id)) return false
          seen.add(item.id)
          return true
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 30)
    } catch {
      return []
    }
  },
  ['buykart:notifications'],
  { revalidate: 60, tags: ['buykart:notifications'] },
)

export const getNotifications = cache(fetchNotifications)
