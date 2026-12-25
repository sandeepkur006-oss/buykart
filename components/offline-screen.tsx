'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RefreshCw, WifiOff } from 'lucide-react'
import { useNetwork } from '@/components/providers/network-provider'
import { cn } from '@/lib/utils'

function OfflineIllustration({ wiggle }: { wiggle: number }) {
  return (
    <motion.svg
      key={wiggle}
      viewBox="0 0 280 220"
      role="img"
      aria-label="Disconnected cloud and Wi-Fi illustration"
      className="h-auto w-full max-w-[260px]"
      initial={{ scale: 0.96, opacity: 0.6 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
    >
      <circle cx="140" cy="122" r="98" className="fill-brand-soft" />
      <circle cx="140" cy="122" r="74" className="fill-glass" />

      {/* Wi-Fi arcs, dimmed because the signal is gone */}
      <motion.g
        animate={{ opacity: [0.9, 0.4, 0.9] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        className="stroke-slate-soft"
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
      >
        <path d="M92 76a68 68 0 0 1 96 0" />
        <path d="M108 94a46 46 0 0 1 64 0" />
        <path d="M124 112a24 24 0 0 1 32 0" />
      </motion.g>
      <circle cx="140" cy="128" r="7" className="fill-rose" />
      <path d="M84 54 196 148" className="stroke-rose" strokeWidth="9" strokeLinecap="round" />

      {/* Floating disconnected cloud */}
      <motion.g
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M104 176c-12 0-21-8.6-21-19.4 0-10.2 8.2-18.6 18.6-19.3 3.9-13.2 16.2-22.8 30.7-22.8 15.5 0 28.5 11.1 31.6 25.8 12.3.6 21.8 9.7 21.8 20.8 0 11.5-9.9 20.9-22.1 20.9H104Z"
          className="fill-ink"
        />
        <circle cx="128" cy="151" r="3.6" className="fill-background" />
        <circle cx="158" cy="151" r="3.6" className="fill-background" />
        <path d="M135 162c4-4.6 13-4.6 17 0" className="stroke-background" fill="none" strokeWidth="3.6" strokeLinecap="round" />
      </motion.g>

      {/* Small disconnected device */}
      <motion.g
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
      >
        <rect x="196" y="34" width="42" height="68" rx="11" className="fill-glass stroke-line" strokeWidth="3" />
        <rect x="205" y="46" width="24" height="38" rx="5" className="fill-surface" />
        <circle cx="217" cy="92" r="3" className="fill-slate-soft" />
      </motion.g>
    </motion.svg>
  )
}

export function OfflineScreen() {
  const { isOffline, retry } = useNetwork()
  const [wiggle, setWiggle] = useState(0)
  const [hint, setHint] = useState(false)

  const handleRetry = () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setHint(true)
      setWiggle((value) => value + 1)
      window.setTimeout(() => setHint(false), 3200)
      return
    }
    retry()
  }

  return (
    <AnimatePresence>
      {isOffline && (
        <motion.div
          key="offline"
          role="alert"
          aria-live="assertive"
          className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-background px-8 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
        >
          <div className="pointer-events-none absolute left-1/2 top-8 -translate-x-1/2 text-[10px] font-bold uppercase tracking-[0.3em] text-muted-foreground">
            Buykart
          </div>

          <motion.div
            key={wiggle}
            initial={{ x: 0 }}
            animate={{ x: [0, -8, 7, -5, 4, 0] }}
            transition={{ duration: 0.45 }}
            className="w-full max-w-[270px]"
          >
            <OfflineIllustration wiggle={wiggle} />
          </motion.div>

          <h2 className="mt-8 text-balance text-2xl font-extrabold leading-tight tracking-tight text-foreground">
            Oops! Network Connection Issue
          </h2>
          <p className="mt-2.5 max-w-[300px] text-pretty text-sm leading-relaxed text-muted-foreground">
            Please check your mobile data or Wi-Fi connection and try again. Your saved deals will be right here when you
            are back online.
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-brand px-8 text-sm font-bold text-card shadow-lg shadow-brand/30 transition active:scale-95"
          >
            <RefreshCw className={cn('h-4 w-4', hint && 'animate-spin')} />
            Retry
          </button>

          <AnimatePresence>
            {hint && (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-rose-soft px-3 py-1.5 text-xs font-bold text-rose"
              >
                <WifiOff className="h-3.5 w-3.5" />
                Still offline — turn on data or Wi-Fi, then tap Retry
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
