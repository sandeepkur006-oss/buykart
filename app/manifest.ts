import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Buykart — Compare Smarter, Save Bigger!',
    short_name: 'Buykart',
    description:
      'Compare prices across Amazon, Flipkart, Myntra, Meesho, Ajio, Croma, Tata CLiQ, Shopsy and more. Earn real cashback on every order — Compare Smarter, Save Bigger!',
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
