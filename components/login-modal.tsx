'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { AuthForm } from '@/components/auth/auth-form'
import { useAuth } from '@/components/providers/auth-provider'
import type { AppSettings } from '@/lib/types'

export function LoginModal({ settings }: { settings: AppSettings }) {
  const { loginOpen, loginMessage, loginMode, closeLogin } = useAuth()
  const { appName, logoUrl } = settings

  useEffect(() => {
    if (!loginOpen) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLogin()
    }
    document.addEventListener('keydown', handleKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
    }
  }, [loginOpen, closeLogin])

  return (
    <AnimatePresence>
      {loginOpen && (
        <motion.div
          key="login-modal"
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <div
            aria-hidden="true"
            onClick={closeLogin}
            className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-modal-title"
            initial={{ y: 48, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 36, opacity: 0, transition: { duration: 0.22 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="relative z-10 max-h-[94dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[2rem] bg-card px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl shadow-ink/30 sm:rounded-[2rem] sm:pb-6"
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line sm:hidden" />
            <button
              type="button"
              onClick={closeLogin}
              aria-label="Close login"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-muted-foreground transition hover:text-foreground active:scale-95"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 pr-10">
              <img
                src={logoUrl}
                alt=""
                className="h-12 w-12 rounded-2xl object-cover shadow-md shadow-ink/15 ring-1 ring-ink/5"
              />
              <div>
                <h2 id="login-modal-title" className="text-xl font-extrabold tracking-tight text-foreground">
                  Join {appName}
                </h2>
                <p className="text-xs font-medium text-muted-foreground">One account for cashback, wishlist &amp; alerts</p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-brand-soft px-3.5 py-3 text-[13px] font-semibold leading-relaxed text-brand-deep">
              <Sparkles aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                {loginMessage ||
                  `Create your free ${appName} account to earn cashback, save products, or set price drop alerts!`}
              </p>
            </div>

            <div className="mt-5">
              <AuthForm key={loginMode} initialMode={loginMode} onSuccess={closeLogin} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
