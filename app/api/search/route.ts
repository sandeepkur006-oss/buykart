import { NextResponse } from 'next/server'
import { getSupabaseProducts } from '@/lib/data'
import { textMatches } from '@/lib/search'

export const dynamic = 'force-dynamic'

/** Searches only live Supabase products — no demo or local catalog items. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const raw = (searchParams.get('q') ?? '').slice(0, 60).trim()

  if (!raw) {
    return NextResponse.json({ products: [], liveCount: 0, query: '' })
  }

  try {
    const products = await getSupabaseProducts()
    const matches = products.filter((product) => textMatches(product, raw)).slice(0, 24)
    return NextResponse.json({ products: matches, liveCount: matches.length, query: raw })
  } catch {
    return NextResponse.json({ products: [], liveCount: 0, query: raw })
  }
}
