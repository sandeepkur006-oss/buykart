'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { ChevronDown, Copy, Gift, Loader2, LogOut, Share2, ShieldCheck, Wallet } from 'lucide-react'
import { AuthForm } from '@/components/auth/auth-form'
import { SettingsSection } from '@/components/profile/settings-section'
import { WithdrawSheet } from '@/components/profile/withdraw-sheet'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { CASHBACK_CONFIRM_DAYS, cashbackExampleText, cashbackRuleText, daysUntilConfirm } from '@/lib/cashback'
import { formatDate, formatINR } from '@/lib/format'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { STORES } from '@/lib/stores'
import {
  WITHDRAWAL_METHOD_LABELS,
  WITHDRAWAL_STATUS_META,
  describeWithdrawalPayout,
  formatWalletAmount,
  normalizeWithdrawalRow,
} from '@/lib/withdrawals'
import type { CashbackSettings, Product, WithdrawalRecord } from '@/lib/types'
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

async function fetchWithdrawals(): Promise<WithdrawalRecord[]> {
  const { data, error } = await getSupabaseBrowserClient()
    .from('withdrawals')
    .select('id, amount, method, payout_details, status, created_at')
    .order('created_at', { ascending: false })
    .limit(25)
  if (error || !data) throw new Error('Could not load withdrawal history')
  return (data as Record<string, unknown>[])
    .map(normalizeWithdrawalRow)
    .filter((record): record is WithdrawalRecord => record !== null)
}

export function ProfileClient({
  cashbackSettings,
  products,
}: {
  cashbackSettings: CashbackSettings
  products: Product[]
}) {
  const { user, meta, initializing, signOut } = useAuth()
  const { toast } = useToast()
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [busyAction, setBusyAction] = useState<string | null>(null)

  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), [products])

  const { data: withdrawals = [], mutate: refreshWithdrawals } = useSWR<WithdrawalRecord[]>(
    user ? ['buykart:withdrawals', user.id] : null,
    fetchWithdrawals,
    {
      revalidateOnFocus: true,
      dedupingInterval: 5000,
      // Keep polling while the Admin Panel still has to approve or pay out a request.
      refreshInterval: (latest) =>
        latest?.some((record) => record.status === 'processing' || record.status === 'approved') ? 15000 : 0,
    },
  )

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
  const percentage = cashbackSettings.userCashbackPercentage
  const minOrder = cashbackSettings.minOrderForCashback
  const minWithdrawal = cashbackSettings.minWithdrawalAmount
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
                Create an account or log in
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

        <SettingsSection cashbackSettings={cashbackSettings} />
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
            <p className="mt-0.5 text-xs font-semibold leading-relaxed text-muted-foreground">
              {cashbackRuleText(percentage, minOrder)}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-gradient-to-br from-brand to-brand-deep p-3.5 text-card shadow-lg shadow-brand/25">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-card/85">Available to Withdraw</p>
            <p className="mt-1.5 break-words text-[26px] font-extrabold leading-none tracking-tight">
              {formatWalletAmount(available)}
            </p>
            <p className="mt-2 text-[10px] font-bold leading-snug text-card/85">
              Confirmed real money — ready to withdraw right now.
            </p>
          </div>
          <div className="rounded-2xl border border-amber/30 bg-amber-soft p-3.5">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber">Pending Confirmation</p>
            <p className="mt-1.5 break-words text-[26px] font-extrabold leading-none tracking-tight text-amber">
              {formatWalletAmount(pendingCashback)}
            </p>
            <p className="mt-2 text-[10px] font-bold leading-snug text-amber/85">
              {pendingCashback > 0
                ? daysToNextConfirm !== null
                  ? `Awaiting store return-period verification · next confirms in ${daysToNextConfirm} day${daysToNextConfirm === 1 ? '' : 's'}`
                  : 'Awaiting store return-period verification…'
                : 'Awaiting store return-period verification — nothing pending right now.'}
            </p>
          </div>
        </div>

        <p className="mt-2.5 rounded-2xl bg-surface px-3.5 py-2.5 text-[11px] font-semibold leading-relaxed text-muted-foreground">
          Pending cashback automatically moves to Available once the store confirms your order.
        </p>

        <p className="mt-2.5 rounded-2xl bg-brand-soft px-3.5 py-2.5 text-[11px] font-semibold leading-relaxed text-brand-deep">
          {cashbackExampleText(percentage)}
        </p>

        <button
          type="button"
          onClick={() => setWithdrawOpen(true)}
          className="mt-3.5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-brand-deep text-sm font-extrabold text-card shadow-lg shadow-brand/30 transition hover:brightness-105 active:scale-[0.99]"
        >
          <ShieldCheck aria-hidden="true" className="h-4 w-4" />
          Withdraw Real Money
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

        <div className="mt-4 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            Withdrawal History
          </p>
          {withdrawals.length === 0 ? (
            <p className="rounded-2xl bg-surface px-3.5 py-2.5 text-[11px] font-medium leading-relaxed text-muted-foreground">
              No withdrawals yet — your real-money payout requests and their live status will appear here.
            </p>
          ) : (
            <ul className="space-y-2">
              {withdrawals.map((record) => {
                const statusMeta = WITHDRAWAL_STATUS_META[record.status]
                return (
                  <li key={record.id} className="flex items-center justify-between gap-2 rounded-2xl bg-surface px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-foreground">{formatWalletAmount(record.amount)}</p>
                      <p className="truncate text-[10px] font-medium text-muted-foreground">
                        {WITHDRAWAL_METHOD_LABELS[record.method]} · {describeWithdrawalPayout(record)}
                      </p>
                      <p className="text-[10px] font-medium text-muted-foreground/80">{formatDate(record.createdAt)}</p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold',
                        statusMeta.tone === 'brand'
                          ? 'bg-brand-soft text-brand-deep'
                          : statusMeta.tone === 'amber'
                            ? 'bg-amber-soft text-amber'
                            : 'bg-rose-soft text-rose',
                      )}
                    >
                      {statusMeta.label}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      <SettingsSection cashbackSettings={cashbackSettings} />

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
        onSaved={() => {
          void refreshWithdrawals()
        }}
      />
    </div>
  )
}
