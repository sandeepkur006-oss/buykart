'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { confirmEligibleClickouts, makeOrderRef, normalizeClickout, roundMoney } from '@/lib/cashback'
import { formatINR } from '@/lib/format'
import type { AuthMode, Clickout, PriceAlert, UserMeta, WithdrawalInput, WithdrawalRequest } from '@/lib/types'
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

/** Returned by a metadata update that decides there is nothing to persist. */
const NO_CHANGE = Symbol('no-change')

function normalizeAlert(raw: unknown): PriceAlert | null {
  if (!raw || typeof raw !== 'object') return null
  const alert = raw as Partial<PriceAlert>
  if (typeof alert.id !== 'string' || !alert.id) return null
  if (typeof alert.productId !== 'string' || !alert.productId) return null
  if (typeof alert.targetPrice !== 'number' || !Number.isFinite(alert.targetPrice) || alert.targetPrice <= 0) return null
  return {
    id: alert.id,
    productId: alert.productId,
    targetPrice: alert.targetPrice,
    createdAt: typeof alert.createdAt === 'string' ? alert.createdAt : new Date().toISOString(),
    ...(typeof alert.triggeredAt === 'string' ? { triggeredAt: alert.triggeredAt } : {}),
    ...(typeof alert.triggeredPrice === 'number' && Number.isFinite(alert.triggeredPrice)
      ? { triggeredPrice: alert.triggeredPrice }
      : {}),
  }
}

function normalizeWithdrawal(raw: unknown): WithdrawalRequest | null {
  if (!raw || typeof raw !== 'object') return null
  const request = raw as Partial<WithdrawalRequest>
  if (typeof request.id !== 'string' || typeof request.upiId !== 'string' || typeof request.at !== 'string') return null
  if (typeof request.amount !== 'number' || !Number.isFinite(request.amount) || request.amount <= 0) return null
  return {
    id: request.id,
    amount: roundMoney(request.amount),
    upiId: request.upiId,
    at: request.at,
    status: 'requested',
  }
}

function normalizeMeta(user: User | null): UserMeta {
  const raw = (user?.user_metadata?.buykart ?? {}) as Partial<UserMeta>
  const clickouts = Array.isArray(raw.clickouts)
    ? raw.clickouts
        .map((item) => normalizeClickout((item ?? {}) as Partial<Clickout>))
        .filter((item): item is Clickout => item !== null)
    : []
  const withdrawals = Array.isArray(raw.withdrawals)
    ? raw.withdrawals
        .map((item) => normalizeWithdrawal(item))
        .filter((item): item is WithdrawalRequest => item !== null)
    : []
  return {
    wishlist: Array.isArray(raw.wishlist) ? raw.wishlist.filter((id): id is string => typeof id === 'string') : [],
    alerts: Array.isArray(raw.alerts)
      ? raw.alerts.map((item) => normalizeAlert(item)).filter((item): item is PriceAlert => item !== null)
      : [],
    clickouts,
    walletAvailable:
      typeof raw.walletAvailable === 'number' && Number.isFinite(raw.walletAvailable) && raw.walletAvailable > 0
        ? roundMoney(raw.walletAvailable)
        : 0,
    withdrawals,
    notifications: raw.notifications !== false,
  }
}

type MetaUpdateResult = UserMeta | null | typeof NO_CHANGE

interface AuthContextValue {
  user: User | null
  meta: UserMeta
  initializing: boolean
  loginOpen: boolean
  loginMessage: string
  loginMode: AuthMode
  openLogin: (message?: string, mode?: AuthMode) => void
  closeLogin: () => void
  signOut: () => Promise<void>
  toggleWishlist: (productId: string) => Promise<'added' | 'removed' | 'auth' | 'error'>
  addAlert: (productId: string, targetPrice: number) => Promise<boolean>
  removeAlert: (alertId: string) => Promise<boolean>
  markAlertsTriggered: (hits: { id: string; price: number }[]) => Promise<void>
  trackClickout: (payload: {
    productId: string
    store: StoreId
    price: number
    cashback: number
  }) => Promise<'tracked' | 'duplicate' | 'auth' | 'error'>
  saveWithdrawal: (input: WithdrawalInput) => Promise<boolean>
  setNotifications: (enabled: boolean) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast()
  const [user, setUser] = useState<User | null>(null)
  const [initializing, setInitializing] = useState(true)
  const [loginOpen, setLoginOpen] = useState(false)
  const [loginMessage, setLoginMessage] = useState('')
  const [loginMode, setLoginMode] = useState<AuthMode>('signup')
  const userRef = useRef<User | null>(null)
  const writeQueueRef = useRef<Promise<unknown>>(Promise.resolve())
  const settledUserRef = useRef<string | null>(null)

  useEffect(() => {
    const supabase = getSupabaseBrowserClient()
    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        userRef.current = data.session?.user ?? null
        setUser(data.session?.user ?? null)
        setInitializing(false)
      })
      .catch(() => {
        if (active) setInitializing(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      userRef.current = session?.user ?? null
      setUser(session?.user ?? null)
      setInitializing(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // Purchase-intent actions (Buy Now, Set Alert, Wishlist) open on Sign Up by default.
  const openLogin = useCallback((message?: string, mode: AuthMode = 'signup') => {
    setLoginMessage(message ?? '')
    setLoginMode(mode)
    setLoginOpen(true)
  }, [])

  const closeLogin = useCallback(() => setLoginOpen(false), [])

  /**
   * All profile writes go through one queue and always start from the latest
   * server copy, so background alert checks and user taps cannot overwrite each other.
   */
  const persistMeta = useCallback(
    (update: (current: UserMeta) => MetaUpdateResult): Promise<boolean> => {
      const task = writeQueueRef.current.then(async () => {
        const latest = userRef.current
        if (!latest) return false
        const current = normalizeMeta(latest)
        const result = update(current)
        if (result === null) return false
        if (result === NO_CHANGE || result === current) return true
        try {
          const { data, error } = await getSupabaseBrowserClient().auth.updateUser({ data: { buykart: result } })
          if (error || !data.user) {
            toast('Could not save your changes. Please try again.', 'error')
            return false
          }
          userRef.current = data.user
          setUser(data.user)
          return true
        } catch {
          toast('Could not reach Buykart. Check your connection and retry.', 'error')
          return false
        }
      })
      writeQueueRef.current = task.catch(() => false)
      return task.catch(() => false)
    },
    [toast],
  )

  // Cashback matures CASHBACK_CONFIRM_DAYS after Buy Now; settle it on login/app open.
  useEffect(() => {
    if (!user || initializing) return
    if (settledUserRef.current === user.id) return
    settledUserRef.current = user.id
    const due = confirmEligibleClickouts(normalizeMeta(user).clickouts)
    if (!due.changed) return
    void persistMeta((current) => {
      const settled = confirmEligibleClickouts(current.clickouts)
      if (!settled.changed) return NO_CHANGE
      return {
        ...current,
        clickouts: settled.clickouts,
        walletAvailable: roundMoney(current.walletAvailable + settled.credited),
      }
    }).then((saved) => {
      if (saved && due.credited > 0) {
        toast(`${formatINR(due.credited)} cashback confirmed and added to your wallet`, 'success')
      }
    })
  }, [user, initializing, persistMeta, toast])

  const toggleWishlist = useCallback<AuthContextValue['toggleWishlist']>(
    async (productId) => {
      if (!user) {
        openLogin('Create your free Buykart account to save products to your wishlist and track their prices!')
        return 'auth'
      }
      let outcome: 'added' | 'removed' = 'added'
      const saved = await persistMeta((current) => {
        const exists = current.wishlist.includes(productId)
        outcome = exists ? 'removed' : 'added'
        return {
          ...current,
          wishlist: exists ? current.wishlist.filter((id) => id !== productId) : [productId, ...current.wishlist],
        }
      })
      if (!saved) return 'error'
      return outcome
    },
    [user, openLogin, persistMeta],
  )

  const addAlert = useCallback<AuthContextValue['addAlert']>(
    async (productId, targetPrice) => {
      if (!user) {
        openLogin('Create your free Buykart account to set a price alert and get notified the moment it drops!')
        return false
      }
      const alert: PriceAlert = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productId,
        targetPrice: Math.round(targetPrice),
        createdAt: new Date().toISOString(),
      }
      return persistMeta((current) => ({
        ...current,
        alerts: [alert, ...current.alerts.filter((item) => item.productId !== productId)].slice(0, 30),
      }))
    },
    [user, openLogin, persistMeta],
  )

  const removeAlert = useCallback<AuthContextValue['removeAlert']>(
    async (alertId) => {
      if (!user) return false
      return persistMeta((current) => ({
        ...current,
        alerts: current.alerts.filter((item) => item.id !== alertId),
      }))
    },
    [user, persistMeta],
  )

  const markAlertsTriggered = useCallback<AuthContextValue['markAlertsTriggered']>(
    async (hits) => {
      if (!user || hits.length === 0) return
      const triggedAt = new Date().toISOString()
      const priceById = new Map(hits.map((hit) => [hit.id, hit.price]))
      await persistMeta((current) => {
        let changed = false
        const alerts = current.alerts.map((alert) => {
          const price = priceById.get(alert.id)
          if (price === undefined) return alert
          if (typeof alert.triggeredPrice === 'number' && price >= alert.triggeredPrice) return alert
          changed = true
          return { ...alert, triggeredAt: triggedAt, triggeredPrice: price }
        })
        return changed ? { ...current, alerts } : NO_CHANGE
      })
    },
    [user, persistMeta],
  )

  const trackClickout = useCallback<AuthContextValue['trackClickout']>(
    async (payload) => {
      if (!user) {
        openLogin('Create your free Buykart account to earn cashback on this order and track it in your wallet!')
        return 'auth'
      }
      let outcome: 'tracked' | 'duplicate' = 'tracked'
      const saved = await persistMeta((current) => {
        const now = Date.now()
        const duplicate = current.clickouts.some(
          (clickout) =>
            clickout.productId === payload.productId &&
            clickout.store === payload.store &&
            now - new Date(clickout.at).getTime() < 60_000,
        )
        if (duplicate) {
          outcome = 'duplicate'
          return NO_CHANGE
        }
        const clickout: Clickout = {
          id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
          orderRef: makeOrderRef(new Date(now)),
          productId: payload.productId,
          store: payload.store,
          price: payload.price,
          cashback: roundMoney(payload.cashback),
          at: new Date(now).toISOString(),
          status: 'pending',
        }
        return { ...current, clickouts: [clickout, ...current.clickouts].slice(0, 50) }
      })
      if (!saved) return 'error'
      return outcome
    },
    [user, openLogin, persistMeta],
  )

  const saveWithdrawal = useCallback<AuthContextValue['saveWithdrawal']>(
    async (input) => {
      if (!user) return false
      const amount = roundMoney(input.amount)
      if (!Number.isFinite(amount) || amount <= 0) return false
      const supabase = getSupabaseBrowserClient()
      try {
        // Server-side RPC validates the live minimum from cashback_settings and
        // the available balance, saves the row and deducts the wallet atomically.
        const { error } = await supabase.rpc('request_withdrawal', {
          p_amount: amount,
          p_method: input.method,
          p_payout_details: input.payoutDetails,
        })
        if (error) {
          const message = error.message || ''
          if (message.includes('BELOW_MINIMUM')) {
            toast('This amount is below the current minimum withdrawal.', 'error')
          } else if (message.includes('INSUFFICIENT_BALANCE')) {
            toast('This amount exceeds your available cashback balance.', 'error')
          } else if (message.includes('AUTH_REQUIRED')) {
            toast('Please log in again to withdraw.', 'error')
          } else {
            toast('Could not save your withdrawal request. Please try again.', 'error')
          }
          return false
        }
        // The RPC deducted walletAvailable in user metadata — refresh the local copy.
        const { data: refreshed } = await supabase.auth.getUser()
        if (refreshed.user) {
          userRef.current = refreshed.user
          setUser(refreshed.user)
        }
        return true
      } catch {
        toast('Could not reach Buykart. Check your connection and retry.', 'error')
        return false
      }
    },
    [user, toast],
  )

  const setNotifications = useCallback<AuthContextValue['setNotifications']>(
    async (enabled) => {
      if (!user) return
      await persistMeta((current) => ({ ...current, notifications: enabled }))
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
    userRef.current = null
    settledUserRef.current = null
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
      loginMode,
      openLogin,
      closeLogin,
      signOut,
      toggleWishlist,
      addAlert,
      removeAlert,
      markAlertsTriggered,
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
      loginMode,
      openLogin,
      closeLogin,
      signOut,
      toggleWishlist,
      addAlert,
      removeAlert,
      markAlertsTriggered,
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
