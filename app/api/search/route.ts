import { NextResponse } from 'next/server'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { TABLES } from '@/lib/supabase/config'
import { buildProductFromSupabaseRow, CATALOG } from '@/lib/catalog'
import { textMatches } from '@/lib/search'
import type { Product } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const raw = (searchParams.get('q') ?? '').slice(0, 60).trim()

  if (!raw) {
    return NextResponse.json({ products: [], liveCount: 0, query: '' })
  }

  // PostgREST `or` filters use commas/parentheses as syntax, so strip them from user input.
  const sanitized = raw.replace(/[(),"'%\\]/g, ' ').replace(/\s+/g, ' ').trim()

  let liveProducts: Product[] = []
  if (sanitized) {
    try {
      const supabase = getSupabaseServerClient()
      const pattern = `%${sanitized}%`
      const { data, error } = await supabase
        .from(TABLES.products)
        .select('*')
        .or(
          `title.ilike.${pattern},brand.ilike.${pattern},category.ilike.${pattern},description.ilike.${pattern}`,
        )
        .limit(24)

      if (!error && data) {
        const rows = data as Record<string, unknown>[]
        liveProducts = rows
          .map((row) => buildProductFromSupabaseRow(row))
          .filter((product): product is Product => product !== null)
      }
    } catch {
      // Live table unavailable — local catalog results still return.
    }
  }

  const localProducts = CATALOG.filter((product) => textMatches(product, raw))
  const seenIds = new Set<string>()
  const products: Product[] = []
  for (const product of [...liveProducts, ...localProducts]) {
    if (seenIds.has(product.id)) continue
    seenIds.add(product.id)
    products.push(product)
  }

  return NextResponse.json({ products, liveCount: liveProducts.length, query: raw })
}
