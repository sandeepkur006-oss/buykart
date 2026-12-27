'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, Search, SearchX, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import useSWR from 'swr'
import { ProductCard } from '@/components/product-card'
import { StoreLogo } from '@/components/store-logo'
import { useNetwork } from '@/components/providers/network-provider'
import {
  AUDIENCE_FILTERS,
  CATEGORY_FILTERS,
  DISCOUNT_FILTERS,
  PRICE_BUCKETS,
  SORT_OPTIONS,
  STORE_FILTERS,
  type SortId,
} from '@/lib/content'
import { activeFilterCount, filterProducts, type SearchQuery } from '@/lib/search'
import { COMPARE_APP_IDS, STORES } from '@/lib/stores'
import type { Category, Product } from '@/lib/types'
import { cn } from '@/lib/utils'

interface LiveSearchResponse {
  products: Product[]
  liveCount: number
  query: string
}

async function fetchLiveSearch(url: string, query: string): Promise<LiveSearchResponse> {
  const response = await fetch(`${url}?q=${encodeURIComponent(query)}`, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('Search request failed')
  return response.json()
}

function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

function Chip({
  active,
  onClick,
  children,
  className,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition active:scale-95',
        active ? 'border-brand bg-brand-soft text-brand-deep' : 'border-line bg-card text-muted-foreground',
        className,
      )}
    >
      {children}
    </button>
  )
}

function CompareApps({ query }: { query: string }) {
  return (
    <section aria-labelledby="compare-apps-title" className="rounded-[1.75rem] border border-line/70 bg-card p-4 shadow-sm shadow-ink/5">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Always On</p>
      <h2 id="compare-apps-title" className="mt-0.5 text-[19px] font-extrabold leading-tight tracking-tight text-foreground">
        Compare Across All 8 Shopping Apps
      </h2>
      <p className="mt-1 text-xs font-medium leading-relaxed text-muted-foreground">
        {query ? (
          <>
            Search <span className="font-bold text-foreground">“{query}”</span> directly on any app:
          </>
        ) : (
          'Tap an app to search its latest prices directly:'
        )}
      </p>

      <ul className="mt-3.5 grid grid-cols-4 gap-2">
        {COMPARE_APP_IDS.map((id) => {
          const store = STORES[id]
          return (
            <li key={id}>
              <a
                href={store.search(query || 'trending offers')}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Search ${query || 'trending offers'} on ${store.name}`}
                className="flex h-full flex-col items-center gap-1 rounded-2xl border border-line/70 bg-glass px-1 py-2.5 text-center transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md hover:shadow-brand/10 active:scale-95"
              >
                <StoreLogo store={store} className="h-11 w-11" />
                <span className="w-full truncate text-[11px] font-bold leading-none text-foreground">{store.name}</span>
                <span className="text-[10px] font-bold leading-none text-brand-deep">Search →</span>
              </a>
            </li>
          )
        })}
      </ul>

      <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground/90">
        <Sparkles aria-hidden="true" className="mt-px h-3 w-3 shrink-0 text-brand" />
        Buykart may earn a commission when you shop via these links — you never pay extra.
      </p>
    </section>
  )
}

function FilterSheet({
  open,
  filters,
  resultsCount,
  onUpdate,
  onReset,
  onClose,
}: {
  open: boolean
  filters: SearchQuery
  resultsCount: number
  onUpdate: (patch: Partial<SearchQuery>) => void
  onReset: () => void
  onClose: () => void
}) {
  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  const numberFromInput = (value: string) => {
    if (value.trim() === '') return null
    const parsed = Number(value)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="filter-sheet"
          className="fixed inset-0 z-[70] flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/55 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Filter products"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.24 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-[480px] flex-col rounded-t-[2rem] bg-card shadow-2xl shadow-ink/30"
          >
            <div className="border-b border-line/70 px-5 pb-3 pt-3">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold tracking-tight text-foreground">Filters</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close filters"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-muted-foreground transition active:scale-95"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Shop For</h3>
                <div className="flex flex-wrap gap-2">
                  {AUDIENCE_FILTERS.map((item) => (
                    <Chip
                      key={item.value}
                      active={filters.audience === item.value}
                      onClick={() => onUpdate({ audience: item.value })}
                    >
                      {item.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Category</h3>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_FILTERS.map((category) => (
                    <Chip
                      key={category}
                      active={filters.categories.includes(category)}
                      onClick={() => onUpdate({ categories: toggleValue<Category>(filters.categories, category) })}
                    >
                      {category}
                    </Chip>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Price Range</h3>
                <div className="flex flex-wrap gap-2">
                  {PRICE_BUCKETS.map((bucket) => (
                    <Chip
                      key={bucket.id}
                      active={filters.buckets.includes(bucket.id)}
                      onClick={() => onUpdate({ buckets: toggleValue(filters.buckets, bucket.id) })}
                    >
                      {bucket.label}
                    </Chip>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="filter-min-price" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Min price (₹)
                    </label>
                    <input
                      id="filter-min-price"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder="Any"
                      value={filters.minPrice ?? ''}
                      onChange={(event) => onUpdate({ minPrice: numberFromInput(event.target.value) })}
                      className="h-11 w-full rounded-2xl border border-line bg-surface px-3.5 text-sm font-semibold text-foreground outline-none placeholder:text-slate-soft focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="filter-max-price" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Max price (₹)
                    </label>
                    <input
                      id="filter-max-price"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder="Any"
                      value={filters.maxPrice ?? ''}
                      onChange={(event) => onUpdate({ maxPrice: numberFromInput(event.target.value) })}
                      className="h-11 w-full rounded-2xl border border-line bg-surface px-3.5 text-sm font-semibold text-foreground outline-none placeholder:text-slate-soft focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/15"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Store</h3>
                <div className="flex flex-wrap gap-2">
                  {STORE_FILTERS.map((id) => {
                    const store = STORES[id]
                    return (
                      <Chip
                        key={id}
                        active={filters.stores.includes(id)}
                        onClick={() => onUpdate({ stores: toggleValue(filters.stores, id) })}
                      >
                        <StoreLogo store={store} className="h-4 w-4" />
                        {store.name}
                      </Chip>
                    )
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Discount</h3>
                <div className="flex flex-wrap gap-2">
                  {DISCOUNT_FILTERS.map((item) => (
                    <Chip
                      key={item.id}
                      active={filters.minDiscount === item.min}
                      onClick={() =>
                        onUpdate({ minDiscount: filters.minDiscount === item.min ? 0 : item.min })
                      }
                    >
                      {item.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Customer Rating</h3>
                <div className="flex flex-wrap gap-2">
                  <Chip active={filters.rating4} onClick={() => onUpdate({ rating4: !filters.rating4 })}>
                    4★ &amp; Above
                  </Chip>
                </div>
              </div>
            </div>

            <div className="border-t border-line/70 bg-card px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={onReset}
                  className="h-12 shrink-0 rounded-2xl bg-surface px-5 text-sm font-bold text-foreground transition active:scale-[0.98]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-12 flex-1 rounded-2xl bg-brand text-sm font-bold text-card shadow-lg shadow-brand/25 transition active:scale-[0.99]"
                >
                  Show {resultsCount} result{resultsCount === 1 ? '' : 's'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function SearchClient({
  products,
  initialQuery,
  initialCategory,
  initialSort,
}: {
  products: Product[]
  initialQuery: string
  initialCategory: Category | null
  initialSort: SortId
}) {
  const { reportFailure } = useNetwork()
  const [query, setQuery] = useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery.trim())
  const [filters, setFilters] = useState<SearchQuery>({
    q: initialQuery.trim(),
    audience: 'All',
    categories: initialCategory ? [initialCategory] : [],
    buckets: [],
    minPrice: null,
    maxPrice: null,
    stores: [],
    minDiscount: 0,
    rating4: false,
    sort: initialSort,
  })
  const [sheetOpen, setSheetOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = query.trim()
      setDebouncedQuery(next)
      setFilters((previous) => (previous.q === next ? previous : { ...previous, q: next }))
    }, 260)
    return () => window.clearTimeout(timer)
  }, [query])

  const { data: liveData, error, isLoading } = useSWR<LiveSearchResponse>(
    debouncedQuery ? ['/api/search', debouncedQuery] : null,
    ([url, value]: [string, string]) => fetchLiveSearch(url, value),
    { keepPreviousData: true, revalidateOnFocus: false, dedupingInterval: 15000, shouldRetryOnError: true, errorRetryCount: 1 },
  )

  useEffect(() => {
    if (error) reportFailure()
  }, [error, reportFailure])

  const baseProducts = useMemo(() => {
    if (!debouncedQuery || !liveData) return products
    const seen = new Set<string>()
    const merged: Product[] = []
    for (const product of [...liveData.products, ...products]) {
      if (seen.has(product.id)) continue
      seen.add(product.id)
      merged.push(product)
    }
    return merged
  }, [debouncedQuery, liveData, products])

  const results = useMemo(
    () => filterProducts(baseProducts, { ...filters, q: debouncedQuery }),
    [baseProducts, filters, debouncedQuery],
  )

  const filterCount = activeFilterCount(filters)

  const updateFilters = (patch: Partial<SearchQuery>) => setFilters((previous) => ({ ...previous, ...patch }))

  const resetFilters = () =>
    setFilters((previous) => ({
      ...previous,
      audience: 'All',
      categories: [],
      buckets: [],
      minPrice: null,
      maxPrice: null,
      stores: [],
      minDiscount: 0,
      rating4: false,
    }))

  const resetAll = () => {
    setQuery('')
    setDebouncedQuery('')
    setFilters({ ...filters, q: '', audience: 'All', categories: [], buckets: [], minPrice: null, maxPrice: null, stores: [], minDiscount: 0, rating4: false })
  }

  const activeChips: { key: string; label: string; remove: () => void }[] = [
    ...filters.categories.map((category) => ({
      key: `cat-${category}`,
      label: category,
      remove: () => updateFilters({ categories: filters.categories.filter((item) => item !== category) }),
    })),
    ...filters.buckets.map((bucketId) => ({
      key: `bucket-${bucketId}`,
      label: PRICE_BUCKETS.find((bucket) => bucket.id === bucketId)?.label ?? bucketId,
      remove: () => updateFilters({ buckets: filters.buckets.filter((item) => item !== bucketId) }),
    })),
    ...(filters.minPrice !== null || filters.maxPrice !== null
      ? [
          {
            key: 'custom-price',
            label: `₹${filters.minPrice ?? 0} – ${filters.maxPrice !== null ? `₹${filters.maxPrice}` : 'Any'}`,
            remove: () => updateFilters({ minPrice: null, maxPrice: null }),
          },
        ]
      : []),
    ...filters.stores.map((id) => ({
      key: `store-${id}`,
      label: STORES[id].name,
      remove: () => updateFilters({ stores: filters.stores.filter((item) => item !== id) }),
    })),
    ...(filters.minDiscount > 0
      ? [
          {
            key: 'discount',
            label: `${filters.minDiscount}%+ Off`,
            remove: () => updateFilters({ minDiscount: 0 }),
          },
        ]
      : []),
    ...(filters.rating4 ? [{ key: 'rating', label: '4★ & Above', remove: () => updateFilters({ rating4: false }) }] : []),
  ]

  return (
    <div className="pb-2">
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 border-b border-line/60 bg-background/90 px-4 pb-3 pt-3 backdrop-blur-xl">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-deep"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search any product — phone, kurta, serum…"
            aria-label="Search products across shopping apps"
            enterKeyHint="search"
            autoComplete="off"
            className="h-12 w-full rounded-full border-2 border-brand/60 bg-card pl-12 pr-11 text-sm font-semibold text-foreground shadow-[0_0_0_5px_var(--brand-soft)] outline-none transition placeholder:font-medium placeholder:text-muted-foreground focus:border-brand focus:ring-4 focus:ring-brand/20"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-muted-foreground transition active:scale-90"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 text-xs font-bold text-background transition active:scale-95"
          >
            <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
            Filters
            {filterCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-extrabold text-card">
                {filterCount}
              </span>
            )}
          </button>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => updateFilters({ sort: option.id })}
                aria-pressed={filters.sort === option.id}
                className={cn(
                  'h-9 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[11px] font-bold transition',
                  filters.sort === option.id
                    ? 'border-brand bg-brand-soft text-brand-deep'
                    : 'border-line bg-card text-muted-foreground',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4 px-4 pt-4">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {AUDIENCE_FILTERS.map((item) => (
            <Chip
              key={item.value}
              active={filters.audience === item.value}
              onClick={() => updateFilters({ audience: item.value })}
            >
              {item.label}
            </Chip>
          ))}
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.remove}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-brand-soft pl-2.5 pr-1.5 text-[11px] font-bold text-brand-deep"
              >
                {chip.label}
                <X aria-hidden="true" className="h-3 w-3" />
              </button>
            ))}
            <button type="button" onClick={resetFilters} className="px-1.5 text-[11px] font-bold text-rose">
              Clear all
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold leading-snug text-foreground">
            {debouncedQuery ? (
              <>
                {results.length} result{results.length === 1 ? '' : 's'} for “{debouncedQuery}”
              </>
            ) : (
              `${results.length} product${results.length === 1 ? '' : 's'} ready to compare`
            )}
          </p>
          {(debouncedQuery || filterCount > 0) && (
            <button type="button" onClick={resetAll} className="shrink-0 text-[11px] font-bold text-brand-deep underline underline-offset-2">
              Reset all
            </button>
          )}
        </div>

        {isLoading && debouncedQuery && (
          <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
            <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            Checking live prices across stores…
          </p>
        )}

        {results.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-[1.75rem] border border-line/70 bg-card p-5 text-center shadow-sm shadow-ink/5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-muted-foreground">
              <SearchX aria-hidden="true" className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-base font-extrabold text-foreground">
              {!debouncedQuery && filterCount === 0 && products.length === 0
                ? 'New deals coming soon'
                : 'No exact matches found'}
            </h2>
            <p className="mx-auto mt-1 max-w-[290px] text-pretty text-[13px] leading-relaxed text-muted-foreground">
              {debouncedQuery
                ? `We couldn’t find “${debouncedQuery}” in Buykart’s catalog right now. Search it directly on your favourite app below, or clear a filter.`
                : !debouncedQuery && filterCount === 0 && products.length === 0
                  ? 'Fresh verified deals are on their way — check back shortly, or search directly on your favourite app below.'
                  : 'No products match these filters. Try widening your price range or clearing a filter.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {filterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-9 rounded-full bg-ink px-4 text-xs font-bold text-background transition active:scale-95"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={resetAll}
                className="h-9 rounded-full bg-surface px-4 text-xs font-bold text-foreground transition active:scale-95"
              >
                Browse all products
              </button>
            </div>
          </div>
        )}

        <CompareApps query={debouncedQuery} />
      </div>

      <FilterSheet
        open={sheetOpen}
        filters={filters}
        resultsCount={results.length}
        onUpdate={updateFilters}
        onReset={resetFilters}
        onClose={() => setSheetOpen(false)}
      />
    </div>
  )
}
