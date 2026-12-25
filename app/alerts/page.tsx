import type { Metadata } from 'next'
import { AlertsClient } from '@/components/alerts/alerts-client'
import { getProducts } from '@/lib/data'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Price Drop Alerts',
  description: 'Track your target prices on Buykart and spot the moment prices drop across your favourite shopping apps.',
}

export default async function AlertsPage() {
  const products = await getProducts()
  return <AlertsClient products={products} />
}
