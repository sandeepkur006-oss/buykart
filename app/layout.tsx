import type { Metadata, Viewport } from 'next'
import { Fraunces, Outfit } from 'next/font/google'
import './globals.css'
import { AppProviders } from '@/components/providers/app-providers'
import { getAppSettings, getCashbackSettings } from '@/lib/data'

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
})

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
})

export const revalidate = 300

export const metadata: Metadata = {
  title: {
    default: 'Buykart — Compare Smarter, Save Bigger!',
    template: '%s | Buykart',
  },
  description:
    'Compare prices across Amazon, Flipkart, Myntra, Meesho, Ajio, Croma, Tata CLiQ and Shopsy, spot fake discounts and earn real cashback on every order. Compare Smarter, Save Bigger!',
  applicationName: 'Buykart',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Buykart',
  },
  formatDetection: { telephone: false },
  other: {
    'mobile-web-app-capable': 'yes',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: [{ url: '/favicon.png', sizes: '32x32', type: 'image/png' }],
  },
  openGraph: {
    title: 'Buykart — Compare Smarter, Save Bigger!',
    description:
      'Compare prices across 12 shopping apps, catch fake discounts and earn real cashback. Compare Smarter, Save Bigger!',
    siteName: 'Buykart',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Buykart — Compare Smarter, Save Bigger!',
    description: 'Compare prices across 12 shopping apps, catch fake discounts and earn real cashback.',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#0F172A',
  colorScheme: 'light',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, cashback] = await Promise.all([getAppSettings(), getCashbackSettings()])

  return (
    <html lang="en-IN" className={`${outfit.variable} ${fraunces.variable} bg-background`}>
      <head>
        <meta name="cuelinks-verification" content="VERIFY-CL-XQ1HFLLS" />
      </head>
      <body className="min-h-dvh bg-shell font-sans text-foreground antialiased">
        <AppProviders settings={settings} cashback={cashback}>{children}</AppProviders>
      </body>
    </html>
  )
}
