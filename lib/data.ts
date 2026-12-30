import { cache } from 'react'
import { classifyBannerSlot } from './banner-routing'
import { getSupabaseServerClient } from './supabase/server'
import { TABLES } from './supabase/config'
import { buildProductFromSupabaseRow, type StorePriceRow } from './catalog'
import { DEFAULT_CASHBACK_SETTINGS, DEFAULT_SETTINGS, DEFAULT_SOCIALS, HERO_BANNERS, SECTION_PROMOS } from './content'
import type { AppSettings, CashbackSettings, HeroBanner, PartnerStore, Product, PromoBanner } from './types'

const asString = (v: unknown, fb = '') => (typeof v === 'string' && v.trim() ? v.trim() : fb)
const asPos = (v: unknown, fb: number) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : fb)
const isTitle = (v: unknown) => typeof v === 'string' && v.trim().length > 1 && v.trim() !== '.' && !/^untitled/i.test(v.trim())
const isUrl = (v: string) => /^https?:\/\//i.test(v)

export const getAppSettings = cache(async (): Promise<AppSettings> => {
  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.from(TABLES.settings).select('*').order('id', { ascending: true }).limit(1)
    if (error || !data || data.length === 0) return DEFAULT_SETTINGS
    const r = data[0] as Record<string, unknown>
    const urls: Record<string, string> = {
      Facebook: asString(r.facebook_url), Instagram: asString(r.instagram_url), Telegram: asString(r.telegram_url),
      X: asString(r.twitter_url), LinkedIn: asString(r.linkedin_url), YouTube: asString(r.youtube_url),
    }
    const socials = DEFAULT_SOCIALS.filter((s) => isUrl(urls[s.name] ?? '')).map((s) => ({ ...s, href: urls[s.name] }))
    return {
      appName: asString(r.app_name, DEFAULT_SETTINGS.appName),
      logoUrl: asString(r.app_logo_url) || asString(r.logo_url, DEFAULT_SETTINGS.logoUrl),
      tagline: asString(r.app_tagline) || asString(r.tagline, DEFAULT_SETTINGS.tagline),
      minOrderForCashback: asPos(r.min_order_for_cashback, DEFAULT_SETTINGS.minOrderForCashback),
      userCashbackPercentage: asPos(r.user_cashback_percentage, DEFAULT_SETTINGS.userCashbackPercentage),
      minWithdrawalAmount: asPos(r.min_withdrawal_amount, DEFAULT_SETTINGS.minWithdrawalAmount),
      socials,
    }
  } catch { return DEFAULT_SETTINGS }
})

export const getCashbackSettings = cache(async (): Promise<CashbackSettings> => {
  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.from(TABLES.cashbackSettings).select('*').order('id', { ascending: true }).limit(1)
    const row = (!error && data && data.length > 0 ? data[0] : (await supabase.from(TABLES.settings).select('*').limit(1)).data?.[0]) as Record<string, unknown> | undefined
    if (!row) return DEFAULT_CASHBACK_SETTINGS
    return {
      userCashbackPercentage: asPos(row.commission_share_percent ?? row.user_cashback_percentage, DEFAULT_CASHBACK_SETTINGS.userCashbackPercentage),
      minOrderForCashback: asPos(row.min_order_for_cashback, DEFAULT_CASHBACK_SETTINGS.minOrderForCashback),
      minWithdrawalAmount: asPos(row.min_withdrawal_amount, DEFAULT_CASHBACK_SETTINGS.minWithdrawalAmount),
    }
  } catch { return DEFAULT_CASHBACK_SETTINGS }
})

export const getSupabaseProducts = cache(async (): Promise<Product[]> => {
  try {
    const supabase = getSupabaseServerClient()
    const [pRes, prRes] = await Promise.all([
      supabase.from(TABLES.products).select('*').order('created_at', { ascending: false }).limit(120),
      supabase.from(TABLES.prices).select('*').limit(1000),
    ])
    if (pRes.error || !pRes.data) return []
    const rows = (pRes.data as Record<string, unknown>[]).filter((r) => r.is_active !== false)
    const byId = new Map<string, StorePriceRow[]>()
    if (!prRes.error && prRes.data) {
      for (const pr of prRes.data as StorePriceRow[]) {
        const pid = typeof pr.product_id === 'string' ? pr.product_id : ''
        if (pid) byId.set(pid, [...(byId.get(pid) ?? []), pr])
      }
    }
    const seen = new Set<string>()
    return rows
      .map((r) => buildProductFromSupabaseRow(r, byId.get(String(r.id)) ?? []))
      .filter((p): p is Product => {
        if (!p || seen.has(p.id)) return false
        seen.add(p.id)
        return true
      })
  } catch { return [] }
})

export const getProducts = cache(async () => getSupabaseProducts())

export const getProduct = cache(async (idOrSlug: string): Promise<Product | null> => {
  const decoded = decodeURIComponent(idOrSlug)
  const products = await getProducts()
  return products.find((p) => p.id === decoded || p.id === idOrSlug || p.title.toLowerCase() === decoded.toLowerCase()) ?? null
})

export const getBanners = cache(async (): Promise<{ hero: HeroBanner[]; promos: Record<string, PromoBanner>; deals: PromoBanner[] }> => {
  const adminHero: HeroBanner[] = []
  const deals: PromoBanner[] = []
  const promos: Record<string, PromoBanner> = { ...SECTION_PROMOS }
  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.from(TABLES.banners).select('*').eq('is_active', true)
    if (!error && data) {
      for (const raw of data as Record<string, unknown>[]) {
        const img = ['image_url', 'banner_url', 'image', 'photo_url', 'url'].map((k) => asString(raw[k])).find(isUrl) ?? ''
        const title = isTitle(raw.title) ? asString(raw.title) : ''
        if (!img && !title) continue
        const subtitle = asString(raw.subtitle) || asString(raw.description)
        const rawLink = asString(raw.link_url) || asString(raw.target_link) || asString(raw.redirect_url)
        const href = rawLink.startsWith('/') || isUrl(rawLink) ? rawLink : ''
        const slot = classifyBannerSlot({ bannerType: asString(raw.banner_type), placement: asString(raw.placement), positionName: asString(raw.position_name), categoryName: asString(raw.category_name) })
        const id = `sb-banner-${asString(raw.id, String(adminHero.length + deals.length))}`
        if (slot === 'deal' || slot === 'hot') {
          const base = SECTION_PROMOS.hot
          const promo: PromoBanner = { ...base, id, title: title || base.title, subtitle: subtitle || base.subtitle, href: href || base.href, image: img || undefined, source: 'supabase' }
          if (slot === 'hot') promos.hot = promo; else deals.push(promo)
        } else if (slot !== 'hero' && SECTION_PROMOS[slot]) {
          const base = SECTION_PROMOS[slot]
          promos[slot] = { ...base, id, title: title || base.title, subtitle: subtitle || base.subtitle, href: href || base.href, image: img || undefined, source: 'supabase' }
        } else if (slot === 'hero' && img) {
          adminHero.push({ id, title: title || 'Buykart Mega Sale', subtitle: subtitle || 'Compare, save and earn cashback.', badge: 'Buykart Exclusive', cta: 'Shop Now', image: img, href: href || '/deals', source: 'supabase' })
        }
      }
    }
  } catch {}
  return { hero: adminHero.length > 0 ? adminHero : HERO_BANNERS, promos, deals }
})

export const getPartnerStores = cache(async (): Promise<PartnerStore[]> => {
  try {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.from(TABLES.partnerStores).select('*').eq('is_active', true)
    if (error || !data) return []
    return (data as Record<string, unknown>[])
      .map((r, i): PartnerStore | null => {
        const name = asString(r.name) || asString(r.store_name)
        const affiliateUrl = asString(r.affiliate_url) || asString(r.link_url) || asString(r.url)
        if (!name || !isUrl(affiliateUrl)) return null
        const rate = Number(r.cashback_rate ?? r.cashback_percent ?? r.cashback_percentage)
        return {
          id: asString(r.id, `store-${i}`), name, logoUrl: asString(r.logo_url) || asString(r.image_url), affiliateUrl,
          cashbackText: asString(r.cashback_text) || (Number.isFinite(rate) && rate > 0 ? `Up to ${rate}% Cashback` : 'Extra Cashback'),
          bgColor: asString(r.bg_color, '#0F172A'),
        }
      })
      .filter((s): s is PartnerStore => s !== null)
  } catch { return [] }
})
