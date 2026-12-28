// Buykart's Supabase project. The publishable key is designed to ship in
// client code — access is governed by Row Level Security in that project.
const PROJECT_URL = 'https://gcunueehisacwiuwbxvy.supabase.co'
const PUBLISHABLE_KEY = 'sb_publishable_j0l80oxb-PMDl2CbEViuXg_5bDGBd5y'

/** Accepts either the bare project URL or one with a `/rest/v1/` suffix. */
function normalizeSupabaseUrl(raw: string) {
  return raw
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '')
}

export const SUPABASE_URL = normalizeSupabaseUrl(
  process.env.NEXT_PUBLIC_BUYKART_SUPABASE_URL || PROJECT_URL,
)
export const SUPABASE_ANON_KEY = (
  process.env.NEXT_PUBLIC_BUYKART_SUPABASE_KEY || PUBLISHABLE_KEY
).trim()

export const TABLES = {
  products: 'products',
  prices: 'product_store_prices',
  banners: 'banners',
  vaultApps: 'vault_apps',
  alerts: 'price_alerts',
  wishlist: 'wishlist',
  settings: 'app_settings',
  cashback: 'cashback_settings',
  cashbackSettings: 'cashback_settings',
  withdrawals: 'withdrawals',
  partnerStores: 'partner_stores',
  notifications: 'app_notifications',
  notificationsFallback: 'notifications',
  feedback: 'feedback',
} as const
