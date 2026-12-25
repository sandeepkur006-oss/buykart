'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  Copy,
  Gift,
  Loader2,
  LogOut,
  Share2,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react'
import { AuthForm } from '@/components/auth/auth-form'
import { SettingsSection } from '@/components/profile/settings-section'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { CASHBACK_CONFIRM_DAYS, daysUntilConfirm } from '@/lib/cashback'
import { formatDate, formatINR } from '@/lib/format'
import { STORES } from '@/lib/stores'
import type { AppSettings, Product } from '@/lib/types'
import { cn } from '@/lib/utils'

function referralCodeFor(userId: string) {
  const clean = userId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  return `BUY${clean.slice(0, 5).padEnd(5, 'X')}`
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const copied = document.execCommand('copy')
      document.body.removeChild(area)
      return copied
    } catch {
      return false
    }
  }
}

function WithdrawSheet({
  open,
  available,
  minWithdrawal,
  onClose,
}: {
  open: boolean
  available: number
  minWithdrawal: number
  onClose: () => void
}) {
  const { saveWithdrawal } = useAuth()
  const { toast } = useToast()
  const [upiId, setUpiId] = useState('')
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const eligible = available >= minWithdrawal && available > 0
  const enteredAmount = Math.floor(Number(amount))

  useEffect(() => {
    if (!open) return
    setAmount(String(Math.floor(available)))
    setError('')
  }, [open, available])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!eligible) {
      setError(`You need at least ${formatINR(minWithdrawal)} in confirmed cashback to withdraw.`)
      return
    }
    if (!Number.isFinite(enteredAmount) || enteredAmount <= 0) {
      setError('Enter a valid amount to withdraw.')
      return
    }
    if (enteredAmount < minWithdrawal) {
      setError(`Minimum withdrawal is ${formatINR(minWithdrawal)}.`)
      return
    }
    if (enteredAmount > available) {
      setError(`You can withdraw up to ${formatINR(available)} right now.`)
      return
    }
    const cleanUpi = upiId.trim()
    if (!/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(cleanUpi)) {
      setError('Enter a valid UPI ID, for example yourname@okhdfcbank.')
      return
    }
    setSaving(true)
    const saved = await saveWithdrawal(enteredAmount, cleanUpi)
    setSaving(false)
    if (saved) {
      toast(`${formatINR(enteredAmount)} withdrawal requested`, 'success')
      setUpiId('')
      onClose()
    } else {
      setError('Could not save your request. Please try again.')
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="withdraw-sheet"
          className="fixed inset-0 z-[75] flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/60 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="withdraw-title"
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
              aria-label="Close withdrawal"
              className="absolute right-4 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-muted-foreground transition active:scale-95"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
            <h2 id="withdraw-title" className="pr-10 text-lg font-extrabold tracking-tight text-foreground">
              Withdraw to UPI
            </h2>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-brand-soft px-3.5 py-3">
              <span className="text-xs font-bold text-brand-deep">Available cashback</span>
              <span className="text-lg font-extrabold tracking-tight text-brand-deep">{formatINR(available)}</span>
            </div>

            {eligible ? (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
                <div>
                  <label
                    htmlFor="withdraw-amount"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Amount to withdraw (₹)
                  </label>
                  <div className="relative">
                    <input
                      id="withdraw-amount"
                      type="number"
                      inputMode="numeric"
                      min={minWithdrawal}
                      max={available}
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      className="h-12 w-full rounded-2xl border border-line bg-surface pl-4 pr-16 text-base font-extrabold text-foreground outline-none transition focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/15"
                    />
                    <button
                      type="button"
                      onClick={() => setAmount(String(Math.floor(available)))}
                      className="absolute right-2 top-1/2 h-8 -translate-y-1/2 rounded-xl bg-brand-soft px-2.5 text-[11px] font-extrabold text-brand-deep transition active:scale-95"
                    >
                      Max
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                    Minimum {formatINR(minWithdrawal)} · You can withdraw up to {formatINR(available)}.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="withdraw-upi"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Your UPI ID
                  </label>
                  <input
                    id="withdraw-upi"
                    type="text"
                    inputMode="email"
                    autoCapitalize="none"
                    autoComplete="off"
                    placeholder="yourname@okhdfcbank"
                    value={upiId}
                    onChange={(event) => setUpiId(event.target.value)}
                    className="h-12 w-full rounded-2xl border border-line bg-surface px-4 text-sm font-semibold text-foreground outline-none transition focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/15"
                  />
                </div>
                {error && (
                  <p role="alert" className="rounded-2xl bg-rose-soft px-3.5 py-2.5 text-xs font-semibold text-rose">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-card shadow-lg shadow-brand/25 transition disabled:opacity-70"
                >
                  {saving && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                  {saving
                    ? 'Saving request…'
                    : enteredAmount > 0
                      ? `Withdraw ${formatINR(enteredAmount)}`
                      : 'Withdraw'}
                </button>
                <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                  Requests are processed within 2 working days to your UPI ID.
                </p>
              </form>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  You need at least <span className="font-extrabold text-foreground">{formatINR(minWithdrawal)}</span> in
                  confirmed cashback before you can withdraw. Cashback confirms {CASHBACK_CONFIRM_DAYS} days after you
                  tap Buy Now and moves into your available balance automatically.
                </p>
                <div className="h-2 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-brand transition-all"
                    style={{ width: `${Math.min(100, Math.round((available / minWithdrawal) * 100))}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-12 w-full rounded-2xl bg-ink text-sm font-bold text-background transition active:scale-[0.99]"
                >
                  Got it
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function ProfileClient({ settings, products }: { settings: AppSettings; products: Product[] }) {
  const { user, meta, initializing, signOut } = useAuth()
  const { toast } = useToast()
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [busyAction, setBusyAction] = useState<string | null>(null)

  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), [products])

  const pendingClickouts = meta.clickouts.filter((clickout) => clickout.status === 'pending')
  const pendingCashback = pendingClickouts.reduce(
    (sum, clickout) => sum + (Number.isFinite(clickout.cashback) ? clickout.cashback : 0),
    0,
  )
  const daysToNextConfirm = pendingClickouts.reduce<number | null>((soonest, clickout) => {
    const days = daysUntilConfirm(clickout)
    if (days <= 0) return soonest
    return soonest === null ? days : Math.min(soonest, days)
  }, null)
  const available = meta.walletAvailable
  const minWithdrawal = settings.minWithdrawalAmount
  const referralCode = user ? referralCodeFor(user.id) : ''

  const handleCopyCode = async () => {
    const ok = await copyText(referralCode)
    toast(ok ? 'Referral code copied!' : 'Could not copy — long-press the code to copy it', ok ? 'success' : 'error')
  }

  const handleShare = async () => {
    const link = `${window.location.origin}/?ref=${referralCode}`
    const text = `Compare prices across 12 shopping apps and earn real cashback with Buykart. Use my code ${referralCode}.`
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'Buykart', text, url: link })
        return
      } catch (shareError) {
        if ((shareError as Error).name === 'AbortError') return
      }
    }
    const ok = await copyText(link)
    toast(ok ? 'Referral link copied!' : 'Could not copy link', ok ? 'success' : 'error')
  }

  const handleWithdrawClick = () => {
    if (available <= 0 || available < minWithdrawal) {
      toast(`Withdrawals unlock once available cashback reaches ${formatINR(minWithdrawal)}.`)
      return
    }
    setWithdrawOpen(true)
  }

  const handleSignOut = async () => {
    setBusyAction('logout')
    await signOut()
    toast('Logged out successfully')
    setBusyAction(null)
  }

  if (initializing) {
    return (
      <div className="space-y-4 px-4 pb-2 pt-4">
        <div className="h-24 animate-pulse rounded-[1.75rem] bg-surface" />
        <div className="h-44 animate-pulse rounded-[1.75rem] bg-surface" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="space-y-5 px-4 pb-2 pt-4">
        <section className="rounded-[1.75rem] border border-line/70 bg-card p-5 shadow-sm shadow-ink/5">
          <div className="flex items-center gap-3">
            <img
              src="/icons/splash-logo.png"
              alt=""
              className="h-12 w-12 rounded-2xl object-cover shadow-md shadow-ink/15 ring-1 ring-ink/5"
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Buykart Account</p>
              <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-foreground">
                Log in to your wallet
              </h1>
            </div>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Track cashback, save products and set price drop alerts — all synced to your Buykart account.
          </p>
          <div className="mt-4">
            <AuthForm />
          </div>
        </section>

        <SettingsSection />
      </div>
    )
  }

  return (
    <div className="space-y-6 px-4 pb-2 pt-4">
      <section aria-label="Account" className="flex items-center gap-3.5 rounded-[1.75rem] border border-line/70 bg-card p-4 shadow-sm shadow-ink/5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-xl font-extrabold uppercase text-background">
          {user.email?.[0] ?? 'B'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">My Account</p>
          <p className="mt-0.5 break-all text-sm font-extrabold leading-snug text-foreground">{user.email}</p>
          <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand-deep">
            <ShieldCheck aria-hidden="true" className="h-3 w-3" />
            Verified · Member since {formatDate(user.created_at) || '2026'}
          </p>
        </div>
      </section>

      <section
        id="refer"
        aria-labelledby="refer-title"
        className="relative scroll-mt-24 overflow-hidden rounded-[1.75rem] bg-ink p-4 text-background shadow-xl shadow-ink/20"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 animate-shine bg-gradient-to-r from-transparent via-glass/10 to-transparent"
        />
        <div className="relative flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-glass/10 text-brand backdrop-blur-sm">
            <Gift aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="refer-title" className="text-lg font-extrabold tracking-tight">
              Refer &amp; Earn
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-soft">
              Share Buykart with friends. When they shop through your link, you both earn extra cashback rewards.
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex items-center gap-2 rounded-2xl border border-dashed border-glass/30 bg-glass/5 p-2 pl-4">
          <span className="flex-1 text-base font-extrabold tracking-[0.18em]">{referralCode}</span>
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Copy referral code"
            className="flex h-9 items-center gap-1.5 rounded-xl bg-glass/10 px-3 text-[11px] font-bold text-background transition active:scale-95"
          >
            <Copy aria-hidden="true" className="h-3.5 w-3.5" />
            Copy
          </button>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="relative mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-extrabold text-card transition hover:bg-brand-deep active:scale-[0.99]"
        >
          <Share2 aria-hidden="true" className="h-4 w-4" />
          Share with Friends
        </button>
      </section>

      <section
        id="wallet"
        aria-labelledby="wallet-title"
        className="scroll-mt-24 rounded-[1.75rem] border border-line/70 bg-card p-4 shadow-sm shadow-ink/5"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
            <Wallet aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="wallet-title" className="text-lg font-extrabold tracking-tight text-foreground">
              Cashback Wallet
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              You earn {settings.userCashbackPercentage}% of every eligible order value back on orders above{' '}
              {formatINR(settings.minOrderForCashback)}.
            </p>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-brand-soft p-3">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-brand-deep">Available</dt>
            <dd className="mt-1 text-2xl font-extrabold tracking-tight text-brand-deep">{formatINR(available)}</dd>
            <p className="mt-0.5 text-[10px] font-semibold text-brand-deep/80">
              {available > 0 ? 'Ready to withdraw' : 'No confirmed cashback yet'}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-soft p-3">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-amber">Pending</dt>
            <dd className="mt-1 text-2xl font-extrabold tracking-tight text-amber">{formatINR(pendingCashback)}</dd>
            <p className="mt-0.5 text-[10px] font-semibold text-amber/80">
              {pendingCashback > 0
                ? daysToNextConfirm !== null
                  ? `Next confirms in ${daysToNextConfirm} day${daysToNextConfirm === 1 ? '' : 's'}`
                  : 'Confirming…'
                : 'Tap Buy Now to start tracking'}
            </p>
          </div>
        </dl>

        <button
          type="button"
          onClick={handleWithdrawClick}
          className={cn(
            'mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold transition active:scale-[0.99]',
            available >= minWithdrawal && available > 0
              ? 'bg-ink text-background'
              : 'bg-surface text-muted-foreground',
          )}
        >
          <Wallet aria-hidden="true" className="h-4 w-4" />
          Withdraw to UPI
        </button>
        <p className="mt-2 text-center text-[11px] font-medium leading-relaxed text-muted-foreground">
          Minimum withdrawal {formatINR(minWithdrawal)} · Cashback confirms {CASHBACK_CONFIRM_DAYS} days after Buy Now.
        </p>

        {meta.clickouts.length > 0 && (
          <details className="group mt-3 rounded-2xl bg-surface px-3.5 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold text-foreground [&::-webkit-details-marker]:hidden">
              Recently tracked orders ({meta.clickouts.length})
              <ChevronDown aria-hidden="true" className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-2">
              {meta.clickouts.slice(0, 8).map((clickout) => {
                const product = productMap.get(clickout.productId)
                const store = STORES[clickout.store]
                const confirmed = clickout.status === 'confirmed'
                const daysLeft = daysUntilConfirm(clickout)
                return (
                  <li key={clickout.id} className="flex items-center gap-2.5 border-t border-line/70 py-2 first:border-t-0">
                    {product && (
                      <img
                        src={product.image}
                        alt=""
                        className="h-9 w-9 shrink-0 rounded-lg border border-line/70 bg-glass object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-bold text-foreground">{product?.title ?? 'Tracked order'}</p>
                      <p className="truncate text-[10px] font-medium text-muted-foreground">
                        {store.name} · {formatDate(clickout.at)} · {clickout.orderRef}
                      </p>
                      <p
                        className={cn(
                          'mt-0.5 text-[10px] font-extrabold',
                          confirmed ? 'text-brand-deep' : 'text-amber',
                        )}
                      >
                        {confirmed
                          ? 'Confirmed · added to available'
                          : daysLeft > 0
                            ? `Pending · confirms in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`
                            : 'Pending · confirming…'}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 text-[11px] font-extrabold',
                        confirmed ? 'text-brand-deep' : 'text-amber',
                      )}
                    >
                      +{formatINR(clickout.cashback)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </details>
        )}

        {meta.withdrawals.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Withdrawal requests</p>
            {meta.withdrawals.slice(0, 3).map((request) => (
              <div key={request.id} className="flex items-center justify-between gap-2 rounded-2xl bg-surface px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-foreground">{formatINR(request.amount)}</p>
                  <p className="truncate text-[10px] font-medium text-muted-foreground">
                    {request.upiId} · {formatDate(request.at)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-soft px-2 py-0.5 text-[10px] font-extrabold capitalize text-amber">
                  {request.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <SettingsSection />

      <button
        type="button"
        onClick={handleSignOut}
        disabled={busyAction === 'logout'}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-rose/25 bg-rose-soft text-sm font-extrabold text-rose transition active:scale-[0.99] disabled:opacity-70"
      >
        {busyAction === 'logout' ? (
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          <LogOut aria-hidden="true" className="h-4 w-4" />
        )}
        Log Out
      </button>

      <WithdrawSheet
        open={withdrawOpen}
        available={available}
        minWithdrawal={minWithdrawal}
        onClose={() => setWithdrawOpen(false)}
      />
    </div>
  )
}
