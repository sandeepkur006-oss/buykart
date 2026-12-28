'use client'

import { createContext, useContext } from 'react'
import type { AppSettings, CashbackSettings } from '@/lib/types'

interface SettingsContextValue {
  settings: AppSettings
  cashback: CashbackSettings
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({
  settings,
  cashback,
  children,
}: SettingsContextValue & { children: React.ReactNode }) {
  return <SettingsContext.Provider value={{ settings, cashback }}>{children}</SettingsContext.Provider>
}

/** Live Admin Panel branding (`app_settings`) and cashback rules (`cashback_settings`). */
export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettings must be used inside SettingsProvider')
  return context
}
