import { NextResponse } from 'next/server'
import { getProducts } from '@/lib/data'

export const revalidate = 60

/** Lightweight price snapshot used by the client-side price alert watcher. */
export async function GET() {
  const products = await getProducts()
  const items: Record<string, { price: number; title: string }> = {}
  for (const product of products) {
    items[product.id] = { price: product.price, title: product.title }
  }
  return NextResponse.json({ items, updatedAt: new Date().toISOString() })
}
