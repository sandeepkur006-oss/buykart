import type { Audience, Category, Product } from './types'
import type { StoreId } from './stores'
import { PRICE_BUCKETS, type SortId } from './content'

export interface SearchQuery {
  q: string
  audience: Audience | 'All'
  categories: Category[]
  buckets: string[]
  minPrice: number | null
  maxPrice: number | null
  stores: StoreId[]
  minDiscount: number
  rating4: boolean
  sort: SortId
}

export const DEFAULT_QUERY: SearchQuery = {
  q: '',
  audience: 'All',
  categories: [],
  buckets: [],
  minPrice: null,
  maxPrice: null,
  stores: [],
  minDiscount: 0,
  rating4: false,
  sort: 'best',
}

export function productHaystack(product: Product) {
  return [product.title, product.brand, product.category, product.description, product.highlight]
    .join(' ')
    .toLowerCase()
}

export function textMatches(product: Product, rawQuery: string) {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return true
  const haystack = productHaystack(product)
  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token))
}

export function activeFilterCount(query: SearchQuery) {
  return (
    query.categories.length +
    query.buckets.length +
    query.stores.length +
    (query.minPrice !== null || query.maxPrice !== null ? 1 : 0) +
    (query.minDiscount > 0 ? 1 : 0) +
    (query.rating4 ? 1 : 0) +
    (query.audience !== 'All' ? 1 : 0)
  )
}

export function filterProducts(products: Product[], query: SearchQuery): Product[] {
  const matchesAudience = (product: Product) => {
    if (query.audience === 'All') return true
    if (query.audience === 'Kids') return product.audience === 'Kids' || product.audience === 'Baby'
    return product.audience === query.audience || product.audience === 'All'
  }

  const matchesPrice = (product: Product) => {
    const price = product.price
    if (query.minPrice !== null && price < query.minPrice) return false
    if (query.maxPrice !== null && price > query.maxPrice) return false
    if (query.buckets.length > 0) {
      const inBucket = query.buckets.some((id) => {
        const bucket = PRICE_BUCKETS.find((entry) => entry.id === id)
        if (!bucket) return false
        return price >= bucket.min && (bucket.max === null || price <= bucket.max)
      })
      if (!inBucket) return false
    }
    return true
  }

  const filtered = products.filter((product) => {
    if (!textMatches(product, query.q)) return false
    if (!matchesAudience(product)) return false
    if (query.categories.length > 0 && !query.categories.includes(product.category)) return false
    if (!matchesPrice(product)) return false
    if (query.stores.length > 0 && !product.offers.some((offer) => query.stores.includes(offer.store))) return false
    if (query.minDiscount > 0 && product.discountPercent < query.minDiscount) return false
    if (query.rating4 && product.rating < 4) return false
    return true
  })

  const sorted = [...filtered]
  switch (query.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price)
      break
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price)
      break
    case 'discount':
      sorted.sort((a, b) => b.discountPercent - a.discountPercent)
      break
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews)
      break
    case 'deal-score':
      sorted.sort((a, b) => b.dealScore - a.dealScore)
      break
    default:
      sorted.sort((a, b) => b.dealScore - a.dealScore)
  }
  return sorted
}

export function parseSort(value: string | undefined): SortId {
  const allowed: SortId[] = ['best', 'price-asc', 'price-desc', 'discount', 'rating', 'deal-score']
  return allowed.includes(value as SortId) ? (value as SortId) : 'best'
}
