'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BellPlus, Loader2, X } from 'lucide-react'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { formatINR } from '@/lib/format'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'

function roundTarget(price: number, factor: number) {
  const step = price >= 1000 ? 10 : 1
  return Math.max(step, Math.round((price * factor) / step) * step)
}

export function PriceAlertSheet({
  open,
  product,
  onClose,
}: {
  open: boolean
  product: Product
  onClose: () => void
}) {
  const { meta, addAlert } = useAuth()
  const { toast } = useToast()
  const existing = meta.alerts.find((alert) => alert.productId === product.id)
  const [target, setTarget] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setTarget(String(existing?.targetPrice ?? roundTarget(product.price, 0.92)))
    setError('')
  }, [open, existing?.targetPrice, product.price])

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  const applyDiscount = (percent: number) => {
    setError('')
    setTarget(String(roundTarget(product.price, 1 - percent / 100)))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    const value = Number(target)
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter a valid target price.')
      return
    }
    if (value >= product.price) {
      setError(`Set a target below the current price of ${formatINR(product.price)} to get a real drop alert.`)
      return
    }
    setSaving(true)
    const saved = await addAlert(product.id, Math.round(value))
    setSaving(false)
    if (saved) {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission()
        } catch {
          // Embedded browsers can reject the prompt; alerts still work in-app.
        }
      }
      toast(`Price alert set at ${formatINR(Math.round(value))}`, 'success')
      onClose()
    } else {
      setError('Could not save your alert. Please try again.')
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="alert-sheet"
          className="fixed inset-0 z-[75] flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/60 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="alert-sheet-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.24 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-[480px] rounded-t-[2rem] bg-card px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl shadow-ink/30"
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close price alert"
              className="absolute right-4 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-muted-foreground transition active:scale-95"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 pr-10">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
                <BellPlus aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 id="alert-sheet-title" className="text-lg font-extrabold tracking-tight text-foreground">
                  Set a Price Drop Alert
                </h2>
                <p className="truncate text-xs font-medium text-muted-foreground">{product.title}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-surface px-3.5 py-3">
              <span className="text-xs font-bold text-muted-foreground">Current lowest price</span>
              <span className="text-base font-extrabold tracking-tight text-foreground">{formatINR(product.price)}</span>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
              <div>
                <label htmlFor="alert-target" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Your target price (₹)
                </label>
                <input
                  id="alert-target"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={product.price - 1}
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  className="h-12 w-full rounded-2xl border border-line bg-surface px-4 text-base font-extrabold text-foreground outline-none transition focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/15"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {[5, 10, 15].map((percent) => (
                  <button
                    key={percent}
                    type="button"
                    onClick={() => applyDiscount(percent)}
                    className={cn(
                      'h-9 rounded-full border px-3.5 text-xs font-bold transition active:scale-95',
                      target === String(roundTarget(product.price, 1 - percent / 100))
                        ? 'border-brand bg-brand-soft text-brand-deep'
                        : 'border-line bg-card text-muted-foreground',
                    )}
                  >
                    {percent}% lower
                  </button>
                ))}
              </div>

              {error && (
                <p role="alert" className="rounded-2xl bg-rose-soft px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-rose">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-card shadow-lg shadow-brand/25 transition hover:bg-brand-deep active:scale-[0.99] disabled:opacity-70"
              >
                {saving && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                {saving ? 'Saving alert…' : 'Notify Me When It Drops'}
              </button>
              <p className="text-center text-[11px] font-medium leading-relaxed text-muted-foreground">
                We check prices while you use Buykart and flag this product the moment it hits your target — plus a
                browser notification if you allow them.
              </p>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
