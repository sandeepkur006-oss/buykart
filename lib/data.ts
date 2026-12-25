import { cache } from 'react'
import { getSupabaseServerClient } from './supabase/server'
import { TABLES } from './supabase/config'
import { CATALOG, buildProductFromSupabaseRow } from './catalog'
import { DEFAULT_SETTINGS, DEFAULT_SOCIALS, HERO_BANNERS, PROMO_BANNERS } from './content'
import type { AppSettings, HeroBanner, Product, PromoBanner, PromoTheme } from './types'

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
export const getAppSettings = cache(async (): Promise<AppSettings> => {
  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase
      .from(TABLES.settings)
      .select('*')
      .order('id', { ascending: true })
      .limit(1)

    if (error || !data || data.length === 0) return DEFAULT_SETTINGS

    const row = data[0] as Record<string, unknown>
    const socials = DEFAULT_SOCIALS.map((social) => {
      if (social.name === 'Instagram') return { ...social, href: asString(row.instagram_url, social.href) }
      if (social.name === 'Telegram') return { ...social, href: asString(row.telegram_url, social.href) }
      if (social.name === 'X') return { ...social, href: asString(row.twitter_url, social.href) }
      if (social.name === 'YouTube') return { ...social, href: asString(row.youtube_url, social.href) }
      if (social.name === 'Facebook') return { ...social, href: asString(row.facebook_url, social.href) }
      if (social.name === 'LinkedIn') return { ...social, href: asString(row.linkedin_url, social.href) }
      return social
    })

    return {
      appName: asString(row.app_name, DEFAULT_SETTINGS.appName),
      tagline: asString(row.app_tagline, DEFAULT_SETTINGS.tagline),
      minOrderForCashback: asPositiveNumber(row.min_order_for_cashback, DEFAULT_SETTINGS.minOrderForCashback),
      userCashbackPercentage: asPositiveNumber(row.user_cashback_percentage, DEFAULT_SETTINGS.userCashbackPercentage),
      minWithdrawalAmount: asPositiveNumber(row.min_withdrawal_amount, DEFAULT_SETTINGS.minWithdrawalAmount),
      socials,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
})

/** Products added from the Buykart admin panel (Supabase `products` table). */
export const getSupabaseProducts = cache(async (): Promise<Product[]> => {
  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase
      .from(TABLES.products)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(60)

    if (error || !data) return []
    const rows = data as Record<string, unknown>[]
    return dedupeById(
      rows
        .map((row) => buildProductFromSupabaseRow(row))
        .filter((product): product is Product => product !== null),
    )
  } catch {
    return []
  }
})

/**
 * Product feed for the app: valid live Supabase rows come first, followed by the
 * curated Buykart catalog. The live `product_store_prices`, `price_alerts`, `wishlist`
 * and `vault_apps` tables are not readable with the publishable key yet (missing
 * grants / not created), so store-price comparisons use the catalog's verified offers
 * and alerts/wishlist persist on the signed-in user's Supabase Auth profile.
 */
export const getProducts = cache(async (): Promise<Product[]> => {
  const live = await getSupabaseProducts()
  const titleSet = new Set(CATALOG.map((product) => product.title.toLowerCase()))
  const uniqueLive = live.filter((product) => !titleSet.has(product.title.toLowerCase()))
  return [...uniqueLive, ...CATALOG]
})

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

const PROMO_THEMES: PromoTheme[] = ['emerald', 'midnight', 'festive']

/** Active banners from Supabase, topped up with curated Buykart banners. */
export const getBanners = cache(async (): Promise<{ hero: HeroBanner[]; promo: PromoBanner[] }> => {
  const hero: HeroBanner[] = []
  const promo: PromoBanner[] = []

  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.from(TABLES.banners).select('*').eq('is_active', true)

    if (!error && data) {
      for (const raw of data as Record<string, unknown>[]) {
        const title = asString(raw.title)
        const image = asString(raw.image_url)
        if (!isMeaningfulTitle(title)) continue

        const rawLink = asString(raw.link_url) || asString(raw.target_link)
        const href = rawLink.startsWith('/') || isWebUrl(rawLink) ? rawLink : '/deals'
        const type = asString(raw.banner_type).toLowerCase()
        const placement = asString(raw.placement).toLowerCase()
        const isPromo = /promo|deal|offer|triple|strip/.test(`${type} ${placement}`)
        const id = `sb-banner-${asString(raw.id, String(hero.length + promo.length))}`

        if (isPromo) {
          promo.push({
            id,
            kicker: 'Buykart Special',
            title,
            highlight: 'Limited period offer',
            subtitle: placement || 'Handpicked by the Buykart team',
            cta: 'Shop Now',
            href,
            theme: PROMO_THEMES[promo.length % PROMO_THEMES.length],
            offer: 'DEAL',
            source: 'supabase',
          })
        } else if (isWebUrl(image)) {
          hero.push({
            id,
            title,
            subtitle: 'Handpicked offer live on Buykart right now.',
            badge: 'Buykart Exclusive',
            cta: 'Shop Now',
            image,
            href,
            source: 'supabase',
          })
        }
      }
    }
  } catch {
    // Fall through to curated banners when Supabase is unreachable.
  }

  return {
    hero: hero.length > 0 ? [...hero, ...HERO_BANNERS] : HERO_BANNERS,
    promo: promo.length > 0 ? [...promo, ...PROMO_BANNERS] : PROMO_BANNERS,
  }
})
