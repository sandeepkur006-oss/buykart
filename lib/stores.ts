export type StoreId =
  | 'amazon'
  | 'flipkart'
  | 'myntra'
  | 'meesho'
  | 'ajio'
  | 'shopsy'
  | 'croma'
  | 'tatacliq'
  | 'nykaa'
  | 'mamaearth'
  | 'shyaway'
  | 'boat'

export interface StoreInfo {
  id: StoreId
  name: string
  logo: string
  domain: string
  home: string
  vaultBadge: string
  search: (query: string) => string
}

const q = encodeURIComponent

export const STORES: Record<StoreId, StoreInfo> = {
  amazon: {
    id: 'amazon',
    name: 'Amazon',
    logo: '/logos/amazon.svg',
    domain: 'amazon.in',
    home: 'https://www.amazon.in',
    vaultBadge: 'Up to 8%',
    search: (s) => `https://www.amazon.in/s?k=${q(s)}`,
  },
  flipkart: {
    id: 'flipkart',
    name: 'Flipkart',
    logo: '/logos/flipkart.png',
    domain: 'flipkart.com',
    home: 'https://www.flipkart.com',
    vaultBadge: 'Up to 6%',
    search: (s) => `https://www.flipkart.com/search?q=${q(s)}`,
  },
  myntra: {
    id: 'myntra',
    name: 'Myntra',
    logo: '/logos/myntra.png',
    domain: 'myntra.com',
    home: 'https://www.myntra.com',
    vaultBadge: 'Up to 12%',
    search: (s) => `https://www.myntra.com/${q(s)}?rawQuery=${q(s)}`,
  },
  meesho: {
    id: 'meesho',
    name: 'Meesho',
    logo: '/logos/meesho.png',
    domain: 'meesho.com',
    home: 'https://www.meesho.com',
    vaultBadge: 'Flat ₹150',
    search: (s) => `https://www.meesho.com/search?q=${q(s)}`,
  },
  ajio: {
    id: 'ajio',
    name: 'Ajio',
    logo: '/logos/ajio.png',
    domain: 'ajio.com',
    home: 'https://www.ajio.com',
    vaultBadge: 'Up to 10%',
    search: (s) => `https://www.ajio.com/search/?text=${q(s)}`,
  },
  shopsy: {
    id: 'shopsy',
    name: 'Shopsy',
    logo: '/logos/shopsy.png',
    domain: 'shopsy.in',
    home: 'https://www.shopsy.in',
    vaultBadge: 'Up to 5%',
    search: (s) => `https://www.shopsy.in/search?q=${q(s)}`,
  },
  croma: {
    id: 'croma',
    name: 'Croma',
    logo: '/logos/croma.png',
    domain: 'croma.com',
    home: 'https://www.croma.com',
    vaultBadge: 'Up to 4%',
    search: (s) => `https://www.croma.com/searchB?q=${q(s)}`,
  },
  tatacliq: {
    id: 'tatacliq',
    name: 'Tata CLiQ',
    logo: '/logos/tatacliq.png',
    domain: 'tatacliq.com',
    home: 'https://www.tatacliq.com',
    vaultBadge: 'Up to 7%',
    search: (s) => `https://www.tatacliq.com/search/?searchCategory=all&text=${q(s)}`,
  },
  nykaa: {
    id: 'nykaa',
    name: 'Nykaa',
    logo: '/logos/nykaa.png',
    domain: 'nykaa.com',
    home: 'https://www.nykaa.com',
    vaultBadge: 'Up to 10%',
    search: (s) => `https://www.nykaa.com/search/result/?q=${q(s)}`,
  },
  mamaearth: {
    id: 'mamaearth',
    name: 'Mamaearth',
    logo: '/logos/mamaearth.png',
    domain: 'mamaearth.in',
    home: 'https://www.mamaearth.in',
    vaultBadge: 'Up to 8%',
    search: (s) => `https://www.mamaearth.in/catalogsearch/result/?q=${q(s)}`,
  },
  shyaway: {
    id: 'shyaway',
    name: 'Shyaway',
    logo: '/logos/shyaway.png',
    domain: 'shyaway.com',
    home: 'https://www.shyaway.com',
    vaultBadge: 'Up to 12%',
    search: (s) => `https://www.shyaway.com/catalogsearch/result/?q=${q(s)}`,
  },
  boat: {
    id: 'boat',
    name: 'boAt',
    logo: '/logos/boat.svg',
    domain: 'boat-lifestyle.com',
    home: 'https://www.boat-lifestyle.com',
    vaultBadge: 'Up to 9%',
    search: (s) => `https://www.boat-lifestyle.com/search?q=${q(s)}`,
  },
}

/** The 12 apps shown in the Smart Cashback Vault on the Home screen. */
export const VAULT_APP_IDS: StoreId[] = [
  'amazon',
  'flipkart',
  'myntra',
  'meesho',
  'ajio',
  'shopsy',
  'croma',
  'tatacliq',
  'nykaa',
  'boat',
  'mamaearth',
  'shyaway',
]

/** The 8 apps always shown in "Compare Across All 8 Shopping Apps". */
export const COMPARE_APP_IDS: StoreId[] = [
  'amazon',
  'flipkart',
  'myntra',
  'meesho',
  'ajio',
  'croma',
  'tatacliq',
  'shopsy',
]

export const COMPARISON_APP_IDS: StoreId[] = [
  'amazon',
  'flipkart',
  'myntra',
  'meesho',
  'ajio',
  'shopsy',
  'croma',
  'tatacliq',
  'nykaa',
  'mamaearth',
  'shyaway',
  'boat',
]

export function getStore(id: StoreId | string): StoreInfo {
  return STORES[id as StoreId] ?? STORES.amazon
}

export function isStoreId(value: string): value is StoreId {
  return Object.prototype.hasOwnProperty.call(STORES, value)
}
