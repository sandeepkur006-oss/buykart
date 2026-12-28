'use client'

import { SWRConfig } from 'swr'
import { AuthProvider } from '@/components/providers/auth-provider'
import { LaunchHomeGuard } from '@/components/providers/launch-home-guard'
import { NetworkProvider } from '@/components/providers/network-provider'
import { PriceAlertWatcher } from '@/components/providers/price-alert-watcher'
import { ToastProvider } from '@/components/providers/toast-provider'
import { BottomNav } from '@/components/bottom-nav'
import { Footer } from '@/components/footer'
import { Header } from '@/components/header'
import { LoginModal } from '@/components/login-modal'
import { OfflineScreen } from '@/components/offline-screen'
import { PwaRegister } from '@/components/pwa-register'
import { SplashScreen } from '@/components/splash-screen'
import type { AppSettings } from '@/lib/types'

const SWR_DEFAULTS = {
  revalidateOnFocus: false,
  revalidateIfStale: false,
  dedupingInterval: 30000,
  keepPreviousData: true,
}

export function AppProviders({ settings, children }: { settings: AppSettings; children: React.ReactNode }) {
  return (
    <SWRConfig value={SWR_DEFAULTS}>
      <NetworkProvider>
        <ToastProvider>
          <AuthProvider>
            <PwaRegister />
            <PriceAlertWatcher />
            <LaunchHomeGuard />
            <SplashScreen settings={settings} />
            <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-background shadow-2xl shadow-ink/15">
              <Header settings={settings} />
              <main className="flex-1">{children}</main>
              <Footer settings={settings} />
              <div aria-hidden="true" className="h-[calc(4rem+env(safe-area-inset-bottom))]" />
            </div>
            <BottomNav />
            <LoginModal settings={settings} />
            <OfflineScreen />
          </AuthProvider>
        </ToastProvider>
      </NetworkProvider>
    </SWRConfig>
  )
}
