import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { classifyBannerSlot } from './banner-routing'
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
  ['buykart:app-settings-v2'],
  { revalidate: 10, tags: ['buykart:settings'] },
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
  ['buykart:cashback-settings-v2'],
  { revalidate: 10, tags: ['buykart:cashback'] },
)

export const getCashbackSettings = cache(fetchCashbackSettings)

const fetchSupabaseProducts = unstable_cache(
  async (): Promise<Product[]> => {
    try {
      const supabase = getSupabaseServerClient()
      const [productsResult, pricesResult] = await Promise.all([
        supabase.from(TABLES.products).select('*').order('created_at', { ascending: false }).limit(120),
        supabase.from(TABLES.prices).select('*').limit(1000),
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
  ['buykart:supabase-products-v2'],
  { revalidate: 10, tags: ['buykart:products'] },
)

export const getSupabaseProducts = cache(fetchSupabaseProducts)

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

function firstImage(raw: Record<string, unknown>) {
  for (const key of ['image_url', 'banner_url', 'image', 'photo_url', 'url']) {
    const value = asString(raw[key])
    if (isWebUrl(value)) return value
  }
  return ''
}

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
          const slot = classifyBannerSlot({
            bannerType: asString(raw.banner_type),
            placement: asString(raw.placement),
            positionName: asString(raw.position_name),
            categoryName: asString(raw.category_name),
          })
          const id = `sb-banner-${asString(raw.id, String(adminHero.length + deals.length))}`

          if (slot === 'deal' || slot === 'hot') {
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
            if (slot === 'hot') promos.hot = promo
            else deals.push(promo)
            continue
          }

          if (slot !== 'hero') {
            const base = SECTION_PROMOS[slot]
            if (!base) continue
            promos[slot] = {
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
      
