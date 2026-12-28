const SECTION_KEYS = ['mobiles', 'electronics', 'fashion', 'beauty', 'home'] as const
const HERO_KEYWORDS = ['hero', 'slider', 'carousel', 'mega banner', 'main banner', 'top banner', 'homepage banner', 'home banner']

export type BannerSlot = 'hero' | 'deal' | 'hot' | (typeof SECTION_KEYS)[number]

/**
 * Section slot for a label. "home" only counts from category names or explicit
 * "kitchen", so a placement like "homepage" or a type like "home hero" never
 * lands in the Home & Kitchen section by mistake.
 */
function sectionKeyFor(labels: string[], allowHome: boolean) {
  const value = labels.join(' ').toLowerCase()
  if (!value.trim()) return null
  if (value.includes('kitchen') || (allowHome && value.includes('home'))) return 'home'
  return SECTION_KEYS.find((key) => key !== 'home' && value.includes(key)) ?? null
}

/** Where an Admin Panel `banners` row is shown: Hot Deals, Deals page, a home section, or the top hero. */
export function classifyBannerSlot(row: {
  bannerType?: string
  placement?: string
  positionName?: string
  categoryName?: string
}): BannerSlot {
  const type = (row.bannerType ?? '').trim().toLowerCase()
  const placement = `${row.placement ?? ''} ${row.positionName ?? ''}`.trim().toLowerCase()

  if (type.includes('deal') || placement.includes('deal')) return 'deal'
  if (type.includes('hot') || placement.includes('hot')) return 'hot'

  const slotText = `${type} ${placement}`
  if (HERO_KEYWORDS.some((keyword) => slotText.includes(keyword))) return 'hero'

  const categoryKey =
    sectionKeyFor([row.categoryName ?? ''], true) ?? sectionKeyFor([type, placement], false)
  return categoryKey ?? 'hero'
}
