'use client'

import { AuthProvider } from '@/components/providers/auth-provider'
import { NetworkProvider } from '@/components/providers/network-provider'
import { ToastProvider } from '@/components/providers/toast-provider'
import { BottomNav } from '@/components/bottom-nav'
import { Footer } from '@/components/footer'
import { Header } from '@/components/header'
import { LoginModal } from '@/components/login-modal'
import { OfflineScreen } from '@/components/offline-screen'
import { PwaRegister } from '@/components/pwa-register'
import { SplashScreen } from '@/components/splash-screen'
import type { AppSettings } from '@/lib/types'

export function AppProviders({ settings, children }: { settings: AppSettings; children: React.ReactNode }) {
  return (
    <NetworkProvider>
      <ToastProvider>
        <AuthProvider>
          <PwaRegister />
          <SplashScreen />
          <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-background shadow-2xl shadow-ink/15">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer socials={settings.socials} />
            <div aria-hidden="true" className="h-[calc(4rem+env(safe-area-inset-bottom))]" />
          </div>
          <BottomNav />
          <LoginModal />
          <OfflineScreen />
        </AuthProvider>
      </ToastProvider>
    </NetworkProvider>
  )
}
