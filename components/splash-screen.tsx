'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { AppSettings } from '@/lib/types'

function taglineLines(tagline: string) {
  const clean = tagline.trim()
  if (!clean) return []
  const comma = clean.indexOf(',')
  if (comma > 0 && comma < clean.length - 1) {
    return [clean.slice(0, comma + 1), clean.slice(comma + 1).trim()]
  }
  return [clean]
}

export function SplashScreen({ settings }: { settings: AppSettings }) {
  const [visible, setVisible] = useState(true)
  const { appName, logoUrl, tagline } = settings
  const lines = taglineLines(tagline)

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 2950)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          role="status"
          aria-label={`${appName} is launching`}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-ink px-8"
          exit={{ y: '-100%', opacity: 0.4, transition: { duration: 0.6, ease: [0.76, 0, 0.24, 1] } }}
        >
          <div className="flex flex-col items-center">
            <motion.img
              src={logoUrl}
              alt={appName}
              className="h-28 w-28 rounded-[2rem] object-cover shadow-2xl shadow-brand/30 ring-1 ring-background/10"
              initial={{ scale: 0.42, opacity: 0, y: 70, rotate: -8 }}
              animate={{ scale: [0.42, 1.08, 1], opacity: 1, y: [70, 0, -4], rotate: 0 }}
              transition={{
                scale: { times: [0, 0.6, 1], duration: 1.05, ease: [0.22, 1, 0.36, 1], delay: 0.15 },
                opacity: { duration: 0.35, delay: 0.15 },
                y: { times: [0, 0.62, 1], duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.15 },
                rotate: { duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 },
              }}
            />
            <motion.h1
              className="mt-7 text-[40px] font-extrabold leading-none tracking-tight text-background"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.5, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              {appName}
              <span className="text-brand">.</span>
            </motion.h1>
            {lines.length > 0 && (
              <motion.p
                className="mt-4 text-balance text-center text-[15px] font-semibold leading-snug text-slate-soft"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.72, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                {lines.map((line, index) => (
                  <span key={`${line}-${index}`}>
                    {index > 0 && <br />}
                    {line}
                  </span>
                ))}
              </motion.p>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-[calc(2.5rem+env(safe-area-inset-bottom))] flex flex-col items-center gap-3">
            <div className="h-1 w-28 overflow-hidden rounded-full bg-background/10">
              <motion.div
                className="h-full w-full origin-left rounded-full bg-brand"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 2.75, ease: 'easeInOut' }}
              />
            </div>
            <motion.p
              className="max-w-[280px] text-balance text-center text-[10px] font-bold uppercase tracking-[0.24em] text-slate-soft"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.5 }}
            >
              {tagline}
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
