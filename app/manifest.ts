import type { MetadataRoute } from 'next'

import { getAppSettings } from '@/lib/data'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { appName, tagline } = await getAppSettings()
  return {
    id: '/',
    name: tagline ? `${appName} — ${tagline}` : appName,
    short_name: appName,
    description: `Compare prices across Amazon, Flipkart, Myntra, Meesho, Ajio, Croma, Tata CLiQ, Shopsy and more. Earn real cashback on every order.${tagline ? ` ${tagline}` : ''}`,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#0F172A',
    theme_color: '#0F172A',
    lang: 'en-IN',
    dir: 'ltr',
    categories: ['shopping', 'finance', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Hot Deals', short_name: 'Deals', url: '/deals?src=shortcut', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Search & Compare', short_name: 'Search', url: '/search?src=shortcut', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Price Alerts', short_name: 'Alerts', url: '/alerts?src=shortcut', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  }
}
