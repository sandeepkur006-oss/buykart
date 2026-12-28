import type { Metadata, Viewport } from 'next'
import { Fraunces, Outfit } from 'next/font/google'
import './globals.css'
import { AppProviders } from '@/components/providers/app-providers'
import { getAppSettings } from '@/lib/data'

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

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAppSettings()
  const { appName, tagline, logoUrl } = settings
  const title = `${appName} — ${tagline}`
  const description = `Compare prices across Amazon, Flipkart, Myntra, Meesho, Ajio, Croma, Tata CLiQ and Shopsy, spot fake discounts and earn real cashback on every order. ${tagline}`

  return {
    title: {
      default: title,
      template: `%s | ${appName}`,
    },
    description,
    applicationName: appName,
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: appName,
    },
    formatDetection: { telephone: false },
    other: {
      'mobile-web-app-capable': 'yes',
      // Cuelinks affiliate channel verification
      'cuelinks-verification': 'VERIFY-CL-XQ1HFLLS',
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
      title,
      description,
      siteName: appName,
      type: 'website',
      locale: 'en_IN',
      images: [{ url: logoUrl }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [logoUrl],
    },
  }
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
  const settings = await getAppSettings()

  return (
    <html lang="en-IN" className={`${outfit.variable} ${fraunces.variable} bg-background`}>
      <body className="min-h-dvh bg-shell font-sans text-foreground antialiased">
        <AppProviders settings={settings}>{children}</AppProviders>
      </body>
    </html>
  )
}
