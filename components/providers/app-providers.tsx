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
import { SettingsProvider } from '@/components/providers/settings-provider'
import type { AppSettings, CashbackSettings } from '@/lib/types'

const SWR_DEFAULTS = {
  revalidateOnFocus: false,
  revalidateIfStale: false,
  dedupingInterval: 30000,
  keepPreviousData: true,
}

export function AppProviders({
  settings,
  cashback,
  children,
}: {
  settings: AppSettings
  cashback: CashbackSettings
  children: React.ReactNode
}) {
  return (
    <SWRConfig value={SWR_DEFAULTS}>
      <NetworkProvider>
        <SettingsProvider settings={settings} cashback={cashback}>
        <ToastProvider>
          <AuthProvider>
            <PwaRegister />
            <PriceAlertWatcher />
            <LaunchHomeGuard />
            <SplashScreen />
            <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-background shadow-2xl shadow-ink/15">
              <Header />
              <main className="flex-1">{children}</main>
              <Footer />
              <div aria-hidden="true" className="h-[calc(4rem+env(safe-area-inset-bottom))]" />
            </div>
            <BottomNav />
            <LoginModal />
            <OfflineScreen />
          </AuthProvider>
        </ToastProvider>
        </SettingsProvider>
      </NetworkProvider>
    </SWRConfig>
  )
}
