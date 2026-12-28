'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { BellRing, CheckCircle2, ChevronDown, Eraser, FileText, HelpCircle, Loader2, Send, ShieldCheck } from 'lucide-react'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { FAQS } from '@/lib/content'
import { cn } from '@/lib/utils'

const LEGAL_LINKS = [
  { href: '/legal/privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { href: '/legal/terms', label: 'Terms of Use', icon: FileText },
  { href: '/legal/affiliate', label: 'Affiliate Disclosure', icon: FileText },
]

export function SettingsSection() {
  const { user, meta, setNotifications, openLogin } = useAuth()
  const { toast } = useToast()
  const [guestNotifications, setGuestNotifications] = useState(true)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [clearing, setClearing] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [sendingFeedback, setSendingFeedback] = useState(false)
  const [feedbackSent, setFeedbackSent] = useState(false)

  const handleFeedback = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const message = feedback.trim()
    if (message.length < 3) return
    if (!user) {
      openLogin('Sign up to send feedback to the Buykart team.')
      return
    }
    setSendingFeedback(true)
    try {
      const { error } = await getSupabaseBrowserClient()
        .from('feedback')
        .insert({ user_id: user.id, user_email: user.email ?? '', message, status: 'New' })
      if (error) {
        toast('Could not send your feedback. Please try again.', 'error')
        return
      }
      setFeedback('')
      setFeedbackSent(true)
      toast('Thank you! Your feedback has been sent to the Buykart team.', 'success')
    } catch {
      toast('Could not reach Buykart. Check your connection and retry.', 'error')
    } finally {
      setSendingFeedback(false)
    }
  }

  const notifications = user ? meta.notifications : guestNotifications

  const handleToggle = async () => {
    const next = !notifications
    if (user) {
      await setNotifications(next)
    } else {
      setGuestNotifications(next)
    }
    if (next && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        const result = await Notification.requestPermission()
        if (result === 'denied') {
          toast('Notifications blocked in browser — price drops still show in the app', 'error')
          return
        }
      } catch {
        // Ignore permission prompt failures; in-app alerts still work.
      }
    }
    toast(next ? 'Price drop notifications on' : 'Price drop notifications off')
  }

  const handleClearCache = async () => {
    setClearing(true)
    try {
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys()
        await Promise.all(keys.map((key) => caches.delete(key)))
      }
      navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_CACHE' })
      toast('Cache cleared — fresh prices will load now', 'success')
    } catch {
      toast('Could not clear cache. Please try again.', 'error')
    } finally {
      setClearing(false)
    }
  }

  return (
    <section id="settings" className="scroll-mt-24 space-y-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Preferences</p>
        <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-foreground">App Settings</h2>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-line/70 bg-card shadow-sm shadow-ink/5">
        <div className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
            <BellRing aria-hidden="true" className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p id="notif-label" className="text-sm font-extrabold text-foreground">
              Price drop notifications
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              In-app and browser alerts when a saved product hits your target price.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notifications}
            aria-labelledby="notif-label"
            onClick={handleToggle}
            className={cn(
              'relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200',
              notifications ? 'bg-brand' : 'bg-line',
            )}
          >
            <span
              className={cn(
                'absolute top-1 h-5 w-5 rounded-full bg-card shadow-sm transition-all duration-200',
                notifications ? 'left-6' : 'left-1',
              )}
            />
          </button>
        </div>

        <div className="h-px bg-line/70" />

        <button
          type="button"
          onClick={handleClearCache}
          disabled={clearing}
          className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-surface/70 disabled:opacity-70"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-surface text-foreground">
            <Eraser aria-hidden="true" className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-foreground">Clear app cache</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              Refresh prices, images and the offline app shell.
            </p>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={cn('h-4 w-4 -rotate-90 shrink-0 text-muted-foreground', clearing && 'animate-spin')}
          />
        </button>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-line/70 bg-card shadow-sm shadow-ink/5">
        <div className="flex items-center gap-2.5 px-4 pb-1 pt-4">
          <HelpCircle aria-hidden="true" className="h-4 w-4 text-brand-deep" />
          <h3 className="text-sm font-extrabold tracking-tight text-foreground">Help &amp; Feedback</h3>
        </div>
        <ul className="divide-y divide-line/70 px-4">
          {FAQS.map((faq, index) => {
            const open = openFaq === index
            return (
              <li key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : index)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left"
                >
                  <span className="text-[13px] font-bold leading-snug text-foreground">{faq.q}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
                      open && 'rotate-180',
                    )}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <p className="pb-3 text-xs leading-relaxed text-muted-foreground">{faq.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
        <form onSubmit={handleFeedback} className="space-y-2.5 border-t border-line/70 p-4">
          <label htmlFor="feedback-message" className="block text-xs font-bold text-foreground">
            Still need help? Send us a message
          </label>
          <textarea
            id="feedback-message"
            value={feedback}
            onChange={(event) => {
              setFeedback(event.target.value)
              setFeedbackSent(false)
            }}
            rows={3}
            maxLength={1000}
            placeholder="Tell us what you need or how we can improve Buykart"
            className="w-full resize-none rounded-2xl border border-line bg-surface px-3.5 py-3 text-sm font-medium text-foreground outline-none transition placeholder:text-slate-soft focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/15"
          />
          {feedbackSent && (
            <p role="status" className="flex items-start gap-2 rounded-2xl bg-brand-soft px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-brand-deep">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              Thank you! Your feedback has been sent to the Buykart team.
            </p>
          )}
          <button
            type="submit"
            disabled={sendingFeedback || feedback.trim().length < 3}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-card shadow-md shadow-brand/25 transition hover:bg-brand-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sendingFeedback ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Send aria-hidden="true" className="h-4 w-4" />}
            Send Feedback
          </button>
        </form>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-line/70 bg-card shadow-sm shadow-ink/5">
        {LEGAL_LINKS.map((item, index) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-3.5 transition hover:bg-surface/70',
                index > 0 && 'border-t border-line/70',
              )}
            >
              <Icon aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1 text-[13px] font-bold text-foreground">{item.label}</span>
              <ChevronDown aria-hidden="true" className="h-4 w-4 -rotate-90 text-muted-foreground" />
            </Link>
          )
        })}
      </div>
    </section>
  )
}
