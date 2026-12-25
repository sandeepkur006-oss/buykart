'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import type { Clickout, PriceAlert, UserMeta, WithdrawalRequest } from '@/lib/types'
import type { StoreId } from '@/lib/stores'
import { useToast } from './toast-provider'

const EMPTY_META: UserMeta = {
  wishlist: [],
  alerts: [],
  clickouts: [],
  walletAvailable: 0,
  withdrawals: [],
  notifications: true,
}

function normalizeMeta(user: User | null): UserMeta {
  const raw = (user?.user_metadata?.buykart ?? {}) as Partial<UserMeta>
  return {
    wishlist: Array.isArray(raw.wishlist) ? raw.wishlist.filter((id): id is string => typeof id === 'string') : [],
    alerts: Array.isArray(raw.alerts)
      ? raw.alerts.filter(
          (alert): alert is PriceAlert =>
            Boolean(alert) && typeof alert.productId === 'string' && typeof alert.targetPrice === 'number',
        )
      : [],
    clickouts: Array.isArray(raw.clickouts)
      ? raw.clickouts.filter(
          (clickout): clickout is Clickout =>
            Boolean(clickout) && typeof clickout.productId === 'string' && typeof clickout.cashback === 'number',
        )
      : [],
    walletAvailable:
      typeof raw.walletAvailable === 'number' && Number.isFinite(raw.walletAvailable) && raw.walletAvailable > 0
        ? raw.walletAvailable
        : 0,
    withdrawals: Array.isArray(raw.withdrawals) ? (raw.withdrawals as WithdrawalRequest[]) : [],
    notifications: raw.notifications !== false,
  }
}

interface AuthContextValue {
  user: User | null
  meta: UserMeta
  initializing: boolean
  loginOpen: boolean
  loginMessage: string
  openLogin: (message?: string) => void
  closeLogin: () => void
  signOut: () => Promise<void>
  toggleWishlist: (productId: string) => Promise<'added' | 'removed' | 'auth' | 'error'>
  addAlert: (productId: string, targetPrice: number) => Promise<boolean>
  removeAlert: (alertId: string) => Promise<boolean>
  trackClickout: (payload: { productId: string; store: StoreId; price: number; cashback: number }) => Promise<void>
  saveWithdrawal: (amount: number, upiId: string) => Promise<boolean>
  setNotifications: (enabled: boolean) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast()
  const [user, setUser] = useState<User | null>(null)
  const [initializing, setInitializing] = useState(true)
  const [loginOpen, setLoginOpen] = useState(false)
  const [loginMessage, setLoginMessage] = useState('')

  useEffect(() => {
    const supabase = getSupabaseBrowserClient()
    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        setUser(data.session?.user ?? null)
        setInitializing(false)
      })
      .catch(() => {
        if (active) setInitializing(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setInitializing(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const openLogin = useCallback((message?: string) => {
    setLoginMessage(message ?? '')
    setLoginOpen(true)
  }, [])

  const closeLogin = useCallback(() => setLoginOpen(false), [])

  const persistMeta = useCallback(
    async (next: UserMeta) => {
      const supabase = getSupabaseBrowserClient()
      try {
        const { data, error } = await supabase.auth.updateUser({ data: { buykart: next } })
        if (error || !data.user) {
          toast('Could not save your changes. Please try again.', 'error')
          return false
        }
        setUser(data.user)
        return true
      } catch {
        toast('Could not reach Buykart. Check your connection and retry.', 'error')
        return false
      }
    },
    [toast],
  )

  const toggleWishlist = useCallback<AuthContextValue['toggleWishlist']>(
    async (productId) => {
      if (!user) {
        openLogin()
        return 'auth'
      }
      const current = normalizeMeta(user)
      const exists = current.wishlist.includes(productId)
      const next: UserMeta = {
        ...current,
        wishlist: exists ? current.wishlist.filter((id) => id !== productId) : [productId, ...current.wishlist],
      }
      const saved = await persistMeta(next)
      if (!saved) return 'error'
      return exists ? 'removed' : 'added'
    },
    [user, openLogin, persistMeta],
  )

  const addAlert = useCallback<AuthContextValue['addAlert']>(
    async (productId, targetPrice) => {
      if (!user) {
        openLogin()
        return false
      }
      const current = normalizeMeta(user)
      const alert: PriceAlert = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productId,
        targetPrice,
        createdAt: new Date().toISOString(),
      }
      const next: UserMeta = {
        ...current,
        alerts: [alert, ...current.alerts.filter((item) => item.productId !== productId)].slice(0, 30),
      }
      return persistMeta(next)
    },
    [user, openLogin, persistMeta],
  )

  const removeAlert = useCallback<AuthContextValue['removeAlert']>(
    async (alertId) => {
      if (!user) return false
      const current = normalizeMeta(user)
      return persistMeta({ ...current, alerts: current.alerts.filter((item) => item.id !== alertId) })
    },
    [user, persistMeta],
  )

  const trackClickout = useCallback<AuthContextValue['trackClickout']>(
    async (payload) => {
      if (!user) return
      const current = normalizeMeta(user)
      const clickout: Clickout = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...payload,
        at: new Date().toISOString(),
      }
      const saved = await persistMeta({ ...current, clickouts: [clickout, ...current.clickouts].slice(0, 12) })
      if (!saved && current.clickouts.length === 0) {
        toast('Cashback tracking could not sync — tap Buy Now again to retry.', 'error')
      }
    },
    [user, persistMeta, toast],
  )

  const saveWithdrawal = useCallback<AuthContextValue['saveWithdrawal']>(
    async (amount, upiId) => {
      if (!user) return false
      const current = normalizeMeta(user)
      if (amount <= 0 || amount > current.walletAvailable) return false
      const request: WithdrawalRequest = {
        id: `${Date.now()}`,
        amount,
        upiId,
        at: new Date().toISOString(),
        status: 'requested',
      }
      return persistMeta({
        ...current,
        walletAvailable: Math.max(0, current.walletAvailable - amount),
        withdrawals: [request, ...current.withdrawals],
      })
    },
    [user, persistMeta],
  )

  const setNotifications = useCallback<AuthContextValue['setNotifications']>(
    async (enabled) => {
      if (!user) return
      const current = normalizeMeta(user)
      await persistMeta({ ...current, notifications: enabled })
    },
    [user, persistMeta],
  )

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient()
    try {
      await supabase.auth.signOut()
    } catch {
      // Local session is cleared below even if the network call fails.
    }
    setUser(null)
  }, [])

  const meta = useMemo(() => (user ? normalizeMeta(user) : EMPTY_META), [user])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      meta,
      initializing,
      loginOpen,
      loginMessage,
      openLogin,
      closeLogin,
      signOut,
      toggleWishlist,
      addAlert,
      removeAlert,
      trackClickout,
      saveWithdrawal,
      setNotifications,
    }),
    [
      user,
      meta,
      initializing,
      loginOpen,
      loginMessage,
      openLogin,
      closeLogin,
      signOut,
      toggleWishlist,
      addAlert,
      removeAlert,
      trackClickout,
      saveWithdrawal,
      setNotifications,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
