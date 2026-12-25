'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { formatINR } from '@/lib/format'

interface PriceSnapshot {
  price: number
  title: string
}

async function fetchPriceSnapshots(url: string): Promise<Record<string, PriceSnapshot>> {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Price check failed')
  const payload = (await response.json()) as { items?: Record<string, PriceSnapshot> }
  return payload.items ?? {}
}

/**
 * Watches live prices against the signed-in user's target prices while the app is open.
 * Each target notifies once per drop; a further drop below the last notified price notifies again.
 */
export function PriceAlertWatcher() {
  const { user, meta, markAlertsTriggered } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const checkingRef = useRef(false)
  const watching = Boolean(user && meta.alerts.length > 0)

  const { data: snapshots } = useSWR(watching ? '/api/products/prices' : null, fetchPriceSnapshots, {
    refreshInterval: 120_000,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
  })

  useEffect(() => {
    if (!snapshots || checkingRef.current) return
    const hits: { id: string; productId: string; price: number; title: string; targetPrice: number }[] = []
    for (const alert of meta.alerts) {
      const snapshot = snapshots[alert.productId]
      if (!snapshot || snapshot.price > alert.targetPrice) continue
      if (typeof alert.triggeredPrice === 'number' && snapshot.price >= alert.triggeredPrice) continue
      hits.push({
        id: alert.id,
        productId: alert.productId,
        price: snapshot.price,
        title: snapshot.title,
        targetPrice: alert.targetPrice,
      })
    }
    if (hits.length === 0) return

    checkingRef.current = true
    void markAlertsTriggered(hits.map((hit) => ({ id: hit.id, price: hit.price }))).finally(() => {
      checkingRef.current = false
    })

    const canNotify =
      meta.notifications &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'

    for (const hit of hits) {
      toast(`${hit.title} dropped to ${formatINR(hit.price)} — target was ${formatINR(hit.targetPrice)}`, 'success')
      if (!canNotify) continue
      try {
        const notification = new Notification('Buykart price drop', {
          body: `${hit.title} is now ${formatINR(hit.price)} — your target was ${formatINR(hit.targetPrice)}.`,
          tag: `buykart-price-${hit.id}`,
          icon: '/icons/icon-192.png',
        })
        notification.onclick = () => {
          window.focus()
          router.push(`/product/${hit.productId}`)
          notification.close()
        }
      } catch {
        // Some embedded browsers expose Notification but throw on construction.
      }
    }
  }, [snapshots, meta.alerts, meta.notifications, markAlertsTriggered, toast, router])

  return null
}
