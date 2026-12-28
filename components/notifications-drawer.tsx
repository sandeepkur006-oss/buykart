'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { BellRing, Loader2, X } from 'lucide-react'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { TABLES } from '@/lib/supabase/config'
import type { AppNotification } from '@/lib/types'

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await getSupabaseBrowserClient()
    .from(TABLES.notifications)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30)
  if (error || !data) throw new Error('notifications')
  return (data as Record<string, unknown>[])
    .filter((row) => row.is_active !== false)
    .map((row) => ({
      id: String(row.id),
      title: text(row.title),
      message: text(row.message) || text(row.body),
      link: text(row.link) || text(row.url),
      createdAt: text(row.created_at),
    }))
    .filter((item) => item.title || item.message)
}

function timeAgo(iso: string) {
  const time = new Date(iso).getTime()
  if (!Number.isFinite(time)) return ''
  const minutes = Math.max(1, Math.round((Date.now() - time) / 60000))
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export function NotificationsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, isLoading, error } = useSWR(open ? 'buykart:notifications' : null, fetchNotifications, {
    revalidateOnFocus: true,
    revalidateIfStale: true,
    dedupingInterval: 5000,
  })

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] flex justify-center">
      <button type="button" aria-label="Close notifications" onClick={onClose} className="absolute inset-0 bg-ink/50" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
        className="relative ml-auto flex h-full w-[88%] max-w-[380px] flex-col bg-background shadow-2xl shadow-ink/30"
      >
        <div className="flex items-center justify-between border-b border-line px-5 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground">Notifications</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-foreground"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {isLoading && (
            <div className="flex justify-center py-10 text-muted-foreground">
              <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
            </div>
          )}
          {!isLoading && error && (
            <p className="rounded-2xl bg-surface px-4 py-6 text-center text-sm font-medium text-muted-foreground">
              Could not load notifications. Please try again.
            </p>
          )}
          {!isLoading && !error && data && data.length === 0 && (
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand-deep">
                <BellRing aria-hidden="true" className="h-5 w-5" />
              </span>
              <p className="text-sm font-bold text-foreground">You&apos;re all caught up</p>
              <p className="text-xs text-muted-foreground">New announcements from Buykart will show up here.</p>
            </div>
          )}
          <ul className="space-y-2.5">
            {data?.map((item) => {
              const body = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-extrabold leading-snug text-foreground">{item.title || item.message}</p>
                    <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">{timeAgo(item.createdAt)}</span>
                  </div>
                  {item.title && item.message && (
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.message}</p>
                  )}
                </>
              )
              const isExternal = /^https?:\/\//i.test(item.link)
              return (
                <li key={item.id}>
                  {item.link ? (
                    <Link
                      href={item.link}
                      onClick={onClose}
                      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className="block rounded-2xl border border-line bg-card px-4 py-3.5 transition active:scale-[0.99]"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="rounded-2xl border border-line bg-card px-4 py-3.5">{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        <div className="border-t border-line px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <Link href="/alerts" onClick={onClose} className="block text-center text-xs font-bold text-brand-deep underline underline-offset-2">
            Manage my price alerts
          </Link>
        </div>
      </aside>
    </div>
  )
}
