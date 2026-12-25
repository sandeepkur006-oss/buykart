'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

interface NetworkContextValue {
  online: boolean
  hasError: boolean
  isOffline: boolean
  retry: () => void
  reportFailure: () => void
}

const NetworkContext = createContext<NetworkContextValue | null>(null)

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [online, setOnline] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    setOnline(navigator.onLine)

    const handleOnline = () => {
      setOnline(true)
      setHasError(false)
    }
    const handleOffline = () => setOnline(false)
    const handleRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason as { message?: string } | string | undefined
      const message = typeof reason === 'string' ? reason : (reason?.message ?? '')
      if (/failed to fetch|networkerror|load failed|network request failed/i.test(message)) {
        if (navigator.onLine) setHasError(true)
        else setOnline(false)
      }
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('unhandledrejection', handleRejection)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('unhandledrejection', handleRejection)
    }
  }, [])

  const reportFailure = useCallback(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) setOnline(false)
    else setHasError(true)
  }, [])

  const retry = useCallback(() => {
    if (typeof navigator === 'undefined') return
    if (navigator.onLine) {
      setOnline(true)
      setHasError(false)
      router.refresh()
    } else {
      setOnline(false)
    }
  }, [router])

  const value = useMemo(
    () => ({ online, hasError, isOffline: !online || hasError, retry, reportFailure }),
    [online, hasError, retry, reportFailure],
  )

  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>
}

export function useNetwork() {
  const context = useContext(NetworkContext)
  if (!context) throw new Error('useNetwork must be used inside NetworkProvider')
  return context
}
