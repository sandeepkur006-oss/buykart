'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, BellOff, Loader2, Megaphone, X } from 'lucide-react'
import useSWR from 'swr'
import { formatDate } from '@/lib/format'
import type { AdminNotification } from '@/lib/types'

async function fetchNotifications(url: string): Promise<AdminNotification[]> {
  const response = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('Could not load announcements')
  const json = (await response.json()) as { notifications?: AdminNotification[] }
  return Array.isArray(json.notifications) ? json.notifications : []
}

export function NotificationsDrawer({
  open,
  appName,
  onClose,
}: {
  open: boolean
  appName: string
  onClose: () => void
}) {
  const { data: notifications = [], error, isLoading, mutate } = useSWR<AdminNotification[]>(
    open ? '/api/notifications' : null,
    fetchNotifications,
    { revalidateOnFocus: true, dedupingInterval: 15000, refreshInterval: 60000 },
  )

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="notifications-drawer"
          className="fixed inset-0 z-[85] flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/55 backdrop-blur-sm" />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="notifications-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%', transition: { duration: 0.24, ease: [0.32, 0.72, 0, 1] } }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            className="relative z-10 flex h-full w-[88%] max-w-[380px] flex-col bg-background shadow-2xl shadow-ink/30"
          >
            <div className="border-b border-line/70 bg-card px-4 pb-4 pt-[calc(1.25rem+env(safe-area-inset-top))]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
                    <Megaphone aria-hidden="true" className="h-[18px] w-[18px]" />
                  </span>
                  <div>
                    <h2 id="notifications-title" className="text-lg font-extrabold tracking-tight text-foreground">
                      Notifications
                    </h2>
                    <p className="text-[11px] font-semibold text-muted-foreground">{appName} announcements</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close notifications"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-muted-foreground transition hover:text-foreground active:scale-95"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs font-semibold text-muted-foreground">
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                  Loading announcements…
                </div>
              ) : error ? (
                <div className="rounded-2xl border border-line/70 bg-card p-5 text-center">
                  <p className="text-sm font-extrabold text-foreground">Couldn&apos;t load announcements</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Check your connection and try again.
                  </p>
                  <button
                    type="button"
                    onClick={() => void mutate()}
                    className="mt-3 inline-flex h-9 items-center rounded-full bg-ink px-4 text-[11px] font-extrabold text-background transition active:scale-95"
                  >
                    Try again
                  </button>
                </div>
              ) : notifications.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-card p-6 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-muted-foreground">
                    <BellOff aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-extrabold text-foreground">You&apos;re all caught up</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    New offers and updates from {appName} will appear here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {notifications.map((item) => {
                    const href = item.link
                    const isInternal = href.startsWith('/')
                    return (
                      <li
                        key={item.id}
                        className="rounded-2xl border border-line/70 bg-card p-3.5 shadow-sm shadow-ink/5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-extrabold leading-snug text-foreground">{item.title}</h3>
                          <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-brand-deep">
                            New
                          </span>
                        </div>
                        {item.message && (
                          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.message}</p>
                        )}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
                          <span className="text-[10px] font-semibold text-muted-foreground/80">
                            {formatDate(item.createdAt)}
                          </span>
                          {href &&
                            (isInternal ? (
                              <Link
                                href={href}
                                onClick={onClose}
                                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-brand-deep"
                              >
                                Open offer
                                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                              </Link>
                            ) : (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-brand-deep"
                              >
                                Open offer
                                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                              </a>
                            ))}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
