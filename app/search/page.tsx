import type { Metadata } from 'next'
import { SearchClient } from '@/components/search/search-client'
import { CATEGORY_FILTERS } from '@/lib/content'
import { getProducts } from '@/lib/data'
import { parseSort } from '@/lib/search'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Search & Compare Prices',
  description:
    'Search any product and compare live prices across Amazon, Flipkart, Myntra, Meesho, Ajio, Croma, Tata CLiQ and Shopsy.',
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string; sort?: string }>
}) {
  const params = await searchParams
  const products = await getProducts()
  const initialCategory =
    CATEGORY_FILTERS.find((category) => category.toLowerCase() === (params.cat ?? '').toLowerCase()) ?? null

  return (
    <SearchClient
      key={`${params.q ?? ''}|${params.cat ?? ''}|${params.sort ?? ''}`}
      products={products}
      initialQuery={params.q ?? ''}
      initialCategory={initialCategory}
      initialSort={parseSort(params.sort)}
    />
  )
}
