const FALLBACK_URL = 'https://gcunueehisacwiuwbxvy.supabase.co'
const FALLBACK_KEY = 'sb_publishable_j0l80oxb-PMDl2CbEViuXg_5bDGBd5y'

/** Accepts either the bare project URL or one with a `/rest/v1/` suffix. */
function normalizeSupabaseUrl(raw: string) {
  return raw
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '')
}

export const SUPABASE_URL = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_URL)
export const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || FALLBACK_KEY).trim()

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
} as const
