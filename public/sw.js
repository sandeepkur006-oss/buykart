const CACHE = 'buykart-shell-v2'

const CORE_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/buykart-logo.jpg',
  '/favicon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/splash-logo.png',
  '/banners/hero-fashion.jpg',
  '/banners/hero-mobiles.jpg',
  '/banners/hero-beauty.jpg',
  '/logos/amazon.svg',
  '/logos/flipkart.png',
  '/logos/myntra.png',
  '/logos/meesho.png',
  '/logos/ajio.png',
  '/logos/shopsy.png',
  '/logos/croma.png',
  '/logos/tatacliq.png',
  '/logos/nykaa.png',
  '/logos/boat.svg',
  '/logos/mamaearth.png',
  '/logos/shyaway.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((asset) => cache.add(asset))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .then(() => event.source && event.source.postMessage({ type: 'CACHE_CLEARED' })),
    )
  }
})

function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/icons/') ||
    pathname.startsWith('/logos/') ||
    pathname.startsWith('/products/') ||
    pathname.startsWith('/banners/') ||
    pathname.startsWith('/social/') ||
    /\.(?:css|js|png|jpg|jpeg|webp|svg|woff2?)$/.test(pathname)
  )
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {})
          return response
        })
        .catch(async () => {
          const cached = (await caches.match(request)) || (await caches.match('/'))
          return cached || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
        }),
    )
    return
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((response) => {
              if (response.ok) {
                const copy = response.clone()
                caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {})
              }
              return response
            })
            .catch(() => cached),
      ),
    )
  }
})
