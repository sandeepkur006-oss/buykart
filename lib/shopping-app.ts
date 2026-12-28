import type { StoreId } from './stores'

const STORE_ANDROID_PACKAGES: Partial<Record<StoreId, string>> = {
  amazon: 'in.amazon.mShop.android.shopping',
  flipkart: 'com.flipkart.android',
  myntra: 'com.myntra.android',
  meesho: 'com.meesho.supply',
  ajio: 'com.ril.ajio',
  shopsy: 'com.flipkart.shopsy',
}

const STORE_HOSTS: Partial<Record<StoreId, string[]>> = {
  amazon: ['amazon.in', 'amazon.com'],
  flipkart: ['flipkart.com'],
  myntra: ['myntra.com'],
  meesho: ['meesho.com'],
  ajio: ['ajio.com'],
  shopsy: ['shopsy.in'],
}

const PRODUCT_PATH_PATTERNS: Partial<Record<StoreId, RegExp>> = {
  amazon: /\/(?:dp|gp\/product)\/[a-z0-9]{10}/i,
  flipkart: /\/p\/[a-z0-9]+/i,
  myntra: /\/\d{5,}(?:\/buy)?\/?$/i,
  meesho: /\/(?:p|product)\/[a-z0-9]+/i,
  ajio: /\/p\/[a-z0-9_]+/i,
  shopsy: /\/(?:product|p)\/[a-z0-9]+/i,
}

const DESTINATION_PARAMS = [
  'url',
  'u',
  'to',
  'redirect',
  'redirect_url',
  'redirecturl',
  'target',
  'dest',
  'destination',
  'deep_link',
  'deeplink',
  'link',
  'murl',
  'landing_page',
  'landingpage',
  'weburl',
  'web_url',
  'dl',
]

const TRACKING_PARAMS = new Set([
  'tag',
  'linkcode',
  'linkid',
  'ascsubtag',
  'ref',
  'ref_',
  'aff',
  'affid',
  'affiliate',
  'affiliateid',
  'cid',
  'clickid',
  'gclid',
  'fbclid',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
])

function resolveStoreKey(storeName: string): StoreId | null {
  const normalized = storeName.toLowerCase().replace(/[^a-z0-9]/g, '')
  const keys = Object.keys(STORE_ANDROID_PACKAGES) as StoreId[]
  return keys.find((key) => normalized.includes(key)) ?? null
}

function parseUrl(value: string, storeKey: StoreId): URL | null {
  try {
    return new URL(value, `https://www.${STORE_HOSTS[storeKey]?.[0] ?? 'amazon.in'}`)
  } catch {
    return null
  }
}

function hostMatchesStore(hostname: string, storeKey: StoreId): boolean {
  const host = hostname.toLowerCase()
  return (STORE_HOSTS[storeKey] ?? []).some((domain) => host === domain || host.endsWith(`.${domain}`))
}

function decodeIfEncoded(value: string): string {
  let output = value.trim()
  for (let pass = 0; pass < 3; pass += 1) {
    if (!/^https?%3a|%2f%2f|^%2f/i.test(output)) break
    try {
      output = decodeURIComponent(output)
    } catch {
      break
    }
  }
  return output
}

function destinationFromParams(parsed: URL): string | null {
  const params = new Map<string, string>()
  parsed.searchParams.forEach((value, key) => params.set(key.toLowerCase(), value))
  for (const key of DESTINATION_PARAMS) {
    const raw = params.get(key)
    if (!raw) continue
    const candidate = decodeIfEncoded(raw)
    if (/^(https?:)?\/\//i.test(candidate) || candidate.startsWith('/')) return candidate
  }
  return null
}

function isProductPath(storeKey: StoreId, pathname: string): boolean {
  const pattern = PRODUCT_PATH_PATTERNS[storeKey]
  return pattern ? pattern.test(pathname) : false
}

function toIntentLocation(parsed: URL): string {
  const host = parsed.hostname.replace(/^(?:www|m)\./i, '')
  const params = new URLSearchParams()
  parsed.searchParams.forEach((value, key) => {
    const lower = key.toLowerCase()
    if (!TRACKING_PARAMS.has(lower) && !lower.startsWith('utm_')) params.append(key, value)
  })
  const query = params.toString()
  return `${host}${parsed.pathname}${query ? `?${query}` : ''}`
}

/** Returns `host/path?query` for the exact product page, unwrapping affiliate redirect params. */
function resolveProductLocation(rawUrl: string, storeKey: StoreId): string | null {
  let candidate = rawUrl.trim()
  if (!candidate) return null

  for (let depth = 0; depth < 4; depth += 1) {
    const parsed = parseUrl(candidate, storeKey)
    if (!parsed) return null
    if (hostMatchesStore(parsed.hostname, storeKey) && isProductPath(storeKey, parsed.pathname)) {
      return toIntentLocation(parsed)
    }
    const next = destinationFromParams(parsed)
    if (!next) return null
    candidate = next
  }
  return null
}

/** Opens the affiliate link so its cookie registers, without navigating the current tab. */
function fireAffiliate(affiliateUrl: string): void {
  const opened = window.open(affiliateUrl, '_blank')
  if (opened) {
    try {
      opened.opener = null
    } catch {
      // Cross-origin windows may reject opener assignment; the link is already open.
    }
    return
  }
  const iframe = document.createElement('iframe')
  iframe.style.display = 'none'
  iframe.src = affiliateUrl
  iframe.setAttribute('aria-hidden', 'true')
  document.body.appendChild(iframe)
  window.setTimeout(() => iframe.remove(), 4000)
}

export function openInShoppingApp(affiliateUrl: string, productUrl: string, storeName: string): void {
  if (typeof window === 'undefined' || !affiliateUrl) return

  const userAgent = navigator.userAgent
  const isAndroid = /Android/i.test(userAgent)
  const isIOS = /iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1)
  const storeKey = resolveStoreKey(storeName)
  const androidPackage = storeKey ? STORE_ANDROID_PACKAGES[storeKey] : undefined
  const productLocation = storeKey
    ? resolveProductLocation(productUrl, storeKey) ?? resolveProductLocation(affiliateUrl, storeKey)
    : null

  // Android: fire the affiliate link so its tracking cookie registers, then hand the
  // exact product page to the installed shopping app via an Intent URI.
  if (isAndroid && androidPackage && productLocation) {
    fireAffiliate(affiliateUrl)
    const fallbackUrl = encodeURIComponent(affiliateUrl)
    window.location.href = `intent://${productLocation}#Intent;scheme=https;package=${androidPackage};S.browser_fallback_url=${fallbackUrl};end`
    return
  }

  // iOS: the same affiliate fire, then a Universal Link opens the installed app
  // (or Safari shows the exact product page when the app is not installed).
  if (isIOS && productLocation) {
    fireAffiliate(affiliateUrl)
    window.location.href = `https://${productLocation}`
    return
  }

  if (isIOS) {
    fireAffiliate(affiliateUrl)
    window.location.href = affiliateUrl
    return
  }

  fireAffiliate(affiliateUrl)
}
