'use client'

import { useEffect, useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Gift,
  Landmark,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react'
import useSWR from 'swr'
import { useAuth } from '@/components/providers/auth-provider'
import { useToast } from '@/components/providers/toast-provider'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { TABLES } from '@/lib/supabase/config'
import { formatINR } from '@/lib/format'
import {
  EMAIL_PATTERN,
  IFSC_PATTERN,
  PHONE_PATTERN,
  UPI_PATTERN,
  WITHDRAWAL_METHOD_LABELS,
  formatWalletAmount,
} from '@/lib/withdrawals'
import type { WithdrawalInput, WithdrawalMethod } from '@/lib/types'
import { cn } from '@/lib/utils'

const STEPS = [
  { id: 1, label: 'Amount' },
  { id: 2, label: 'Payout' },
  { id: 3, label: 'Confirm' },
] as const

const METHODS: {
  id: WithdrawalMethod
  title: string
  subtitle: string
  icon: typeof Smartphone
  badge?: string
}[] = [
  {
    id: 'gpay_upi',
    title: 'Google Pay / UPI Instant Transfer',
    subtitle: 'Send to a UPI ID or your Google Pay mobile number',
    icon: Smartphone,
    badge: 'Instant',
  },
  {
    id: 'bank_transfer',
    title: 'Direct Bank Account Transfer',
    subtitle: 'IMPS / NEFT to any Indian bank account',
    icon: Landmark,
    badge: 'IMPS/NEFT',
  },
  {
    id: 'phonepe_paytm',
    title: 'PhonePe / Paytm UPI',
    subtitle: 'Instant transfer to your PhonePe or Paytm UPI ID',
    icon: Wallet,
  },
  {
    id: 'gift_voucher',
    title: 'Amazon Pay / Flipkart E-Gift Voucher',
    subtitle: 'E-gift voucher delivered to your email inbox',
    icon: Gift,
  },
]

interface PayoutFields {
  gpayHandle: string
  phonepeUpi: string
  holderName: string
  bankName: string
  accountNumber: string
  accountConfirm: string
  ifsc: string
  voucherBrand: 'Amazon Pay' | 'Flipkart'
  voucherEmail: string
}

const EMPTY_FIELDS: PayoutFields = {
  gpayHandle: '',
  phonepeUpi: '',
  holderName: '',
  bankName: '',
  accountNumber: '',
  accountConfirm: '',
  ifsc: '',
  voucherBrand: 'Amazon Pay',
  voucherEmail: '',
}

const inputClass =
  'h-12 w-full rounded-2xl border border-line bg-surface px-4 text-sm font-semibold text-foreground outline-none transition placeholder:font-medium placeholder:text-slate-soft focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/15'

const labelClass = 'mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground'

async function fetchLiveMinWithdrawal() {
  const supabase = getSupabaseBrowserClient()
  const readFrom = async (table: string) => {
    const { data, error } = await supabase
      .from(table)
      .select('min_withdrawal_amount')
      .order('id', { ascending: true })
      .limit(1)
      .maybeSingle()
    if (error || !data) return null
    const value = Number((data as { min_withdrawal_amount?: unknown }).min_withdrawal_amount)
    return Number.isFinite(value) && value > 0 ? value : null
  }
  return (await readFrom(TABLES.cashbackSettings)) ?? (await readFrom(TABLES.settings))
}

function validateAmount(raw: string, available: number, minWithdrawal: number) {
  if (raw.trim() === '') return 'Enter the amount you want to withdraw.'
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) return 'Enter a valid amount.'
  if (value < minWithdrawal) return `Minimum withdrawal is ${formatINR(minWithdrawal)}.`
  if (value > available) return `You can withdraw up to ${formatWalletAmount(available)} right now.`
  return ''
}

function buildPayout(method: WithdrawalMethod, fields: PayoutFields): { details?: Record<string, string>; destination?: string; error?: string } {
  if (method === 'gpay_upi') {
    const handle = fields.gpayHandle.trim()
    if (!handle) return { error: 'Enter your UPI ID or Google Pay number.' }
    if (UPI_PATTERN.test(handle)) return { details: { upi_id: handle }, destination: handle }
    const digits = handle.replace(/\s+/g, '')
    if (PHONE_PATTERN.test(digits)) {
      return { details: { gpay_number: digits }, destination: `${digits} (Google Pay)` }
    }
    return { error: 'Enter a valid UPI ID (like name@okhdfcbank) or a 10-digit Google Pay number.' }
  }
  if (method === 'phonepe_paytm') {
    const upi = fields.phonepeUpi.trim()
    if (!UPI_PATTERN.test(upi)) return { error: 'Enter a valid PhonePe / Paytm UPI ID (like name@ybl).' }
    return { details: { upi_id: upi }, destination: upi }
  }
  if (method === 'bank_transfer') {
    const holder = fields.holderName.trim()
    const bank = fields.bankName.trim()
    const account = fields.accountNumber.trim()
    const confirm = fields.accountConfirm.trim()
    const ifsc = fields.ifsc.trim().toUpperCase()
    if (holder.length < 3) return { error: 'Enter the account holder name as per bank records.' }
    if (bank.length < 2) return { error: 'Enter your bank name.' }
    if (!/^\d{9,18}$/.test(account)) return { error: 'Enter a valid account number (9–18 digits).' }
    if (confirm !== account) return { error: 'Account numbers do not match. Please re-enter carefully.' }
    if (!IFSC_PATTERN.test(ifsc)) return { error: 'Enter a valid 11-character IFSC code (like HDFC0001234).' }
    return {
      details: { account_holder_name: holder, bank_name: bank, account_number: account, ifsc_code: ifsc },
      destination: `${bank} ••••${account.slice(-4)} (${ifsc})`,
    }
  }
  if (method === 'gift_voucher') {
    const email = fields.voucherEmail.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(email)) return { error: 'Enter a valid email to receive your e-gift voucher.' }
    return {
      details: { voucher_brand: fields.voucherBrand, email },
      destination: `${fields.voucherBrand} e-gift voucher · ${email}`,
    }
  }
  return { error: 'Choose a payout method to continue.' }
}

export function WithdrawSheet({
  open,
  available,
  minWithdrawal: settingsMinWithdrawal,
  onClose,
  onSaved,
}: {
  open: boolean
  available: number
  minWithdrawal: number
  onClose: () => void
  onSaved: () => void
}) {
  const { user, saveWithdrawal } = useAuth()
  const { toast } = useToast()
  const id = useId()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<WithdrawalMethod | null>(null)
  const [fields, setFields] = useState<PayoutFields>(EMPTY_FIELDS)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const { data: liveMin } = useSWR(open ? 'buykart:cashback-settings:min-withdrawal' : null, fetchLiveMinWithdrawal, {
    revalidateOnFocus: true,
    dedupingInterval: 5000,
  })
  const minWithdrawal = liveMin ?? settingsMinWithdrawal
  const eligible = available >= minWithdrawal && available > 0

  useEffect(() => {
    if (!open) return
    setStep(1)
    setAmount('')
    setMethod(null)
    setFields(EMPTY_FIELDS)
    setPassword('')
    setShowPassword(false)
    setError('')
    setSaving(false)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, saving, onClose])

  const amountValue = Math.round(Number(amount) * 100) / 100
  const amountError = amount.trim() === '' ? '' : validateAmount(amount, available, minWithdrawal)
  const payoutResult = method ? buildPayout(method, fields) : null

  const setField = <K extends keyof PayoutFields>(key: K, value: PayoutFields[K]) =>
    setFields((previous) => ({ ...previous, [key]: value }))

  const goToPayout = () => {
    const message = validateAmount(amount, available, minWithdrawal)
    if (message) {
      setError(message)
      return
    }
    setError('')
    setStep(2)
  }

  const goToConfirm = () => {
    if (!method) {
      setError('Choose a payout method to continue.')
      return
    }
    const result = buildPayout(method, fields)
    if (result.error) {
      setError(result.error)
      return
    }
    setError('')
    setStep(3)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    setError('')
    if (!user) {
      setError('Please log in to withdraw.')
      return
    }
    if (!method) {
      setError('Choose a payout method to continue.')
      return
    }
    const result = buildPayout(method, fields)
    if (result.error || !result.details) {
      setError(result.error ?? 'Check your payout details and try again.')
      return
    }
    if (password.length < 6) {
      setError('Enter your Buykart account password to authorise this withdrawal.')
      return
    }

    setSaving(true)
    try {
      const liveMinValue = await fetchLiveMinWithdrawal().catch(() => null)
      const activeMin = liveMinValue ?? minWithdrawal
      if (amountValue < activeMin) {
        setStep(1)
        setError(`Minimum withdrawal is ${formatINR(activeMin)}.`)
        setSaving(false)
        return
      }
      if (amountValue > available) {
        setStep(1)
        setError(`You can withdraw up to ${formatWalletAmount(available)} right now.`)
        setSaving(false)
        return
      }

      const supabase = getSupabaseBrowserClient()
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: user.email ?? '',
        password,
      })
      if (authError) {
        setError('Incorrect password. Please try again.')
        setSaving(false)
        return
      }

      const payload: WithdrawalInput = { amount: amountValue, method, payoutDetails: result.details }
      const saved = await saveWithdrawal(payload)
      if (!saved) {
        setError('Could not save your withdrawal request. Please try again.')
        setSaving(false)
        return
      }
      toast(`${formatWalletAmount(amountValue)} withdrawal requested — processing now`, 'success')
      onSaved()
      onClose()
    } catch {
      setError('Something went wrong. Please check your connection and try again.')
    } finally {
      setSaving(false)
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
          <div aria-hidden="true" onClick={() => !saving && onClose()} className="absolute inset-0 bg-ink/60 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.24 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[2rem] bg-card px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl shadow-ink/30"
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
            <button
              type="button"
              onClick={() => !saving && onClose()}
              aria-label="Close withdrawal"
              className="absolute right-4 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-muted-foreground transition active:scale-95"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-2.5 pr-10">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
                <Wallet aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 id={`${id}-title`} className="text-lg font-extrabold tracking-tight text-foreground">
                  Withdraw Real Money
                </h2>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-extrabold text-brand-deep">
                  <ShieldCheck aria-hidden="true" className="h-3 w-3" />
                  100% Secure &amp; Encrypted
                </span>
              </div>
            </div>

            <ol className="mt-4 flex items-center gap-1.5" aria-label="Withdrawal steps">
              {STEPS.map((item, index) => (
                <li key={item.id} className="flex flex-1 items-center gap-1.5">
                  <span
                    aria-current={step === item.id ? 'step' : undefined}
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold',
                      step === item.id
                        ? 'bg-brand text-card'
                        : step > item.id
                          ? 'bg-brand-soft text-brand-deep'
                          : 'bg-surface text-muted-foreground',
                    )}
                  >
                    {step > item.id ? <CheckCircle2 aria-hidden="true" className="h-4 w-4" /> : item.id}
                  </span>
                  <span
                    className={cn(
                      'text-[11px] font-bold',
                      step === item.id ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {item.label}
                  </span>
                  {index < STEPS.length - 1 && <span aria-hidden="true" className="h-px flex-1 bg-line" />}
                </li>
              ))}
            </ol>

            <div className="mt-3 flex items-center justify-between rounded-2xl bg-brand-soft px-3.5 py-3">
              <span className="text-xs font-bold text-brand-deep">Available to Withdraw</span>
              <span className="text-lg font-extrabold tracking-tight text-brand-deep">
                {formatWalletAmount(available)}
              </span>
            </div>

            {step === 1 && (
              <div className="mt-4 space-y-3.5">
                {!eligible && (
                  <p
                    role="status"
                    className="rounded-2xl bg-amber-soft px-3.5 py-3 text-xs font-semibold leading-relaxed text-amber"
                  >
                    {`Minimum withdrawal is ${formatINR(minWithdrawal)}. You currently have ${formatWalletAmount(available)} in confirmed cashback. Pending cashback automatically moves to Available once the store confirms your order.`}
                  </p>
                )}

                <div>
                  <label htmlFor={`${id}-amount`} className={labelClass}>
                    Amount to withdraw (₹)
                  </label>
                  <input
                    id={`${id}-amount`}
                    type="number"
                    inputMode="decimal"
                    min={minWithdrawal}
                    max={available}
                    step="0.01"
                    placeholder={`Minimum ${formatINR(minWithdrawal)}`}
                    value={amount}
                    onChange={(event) => {
                      setAmount(event.target.value)
                      setError('')
                    }}
                    className={cn(inputClass, 'h-14 text-base font-extrabold')}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setAmount(String(Math.floor(available * 100) / 100))
                      setError('')
                    }}
                    className="mt-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-brand/30 bg-brand-soft text-xs font-extrabold text-brand-deep transition active:scale-[0.99]"
                  >
                    <Wallet aria-hidden="true" className="h-3.5 w-3.5" />
                    Withdraw Full Available Balance ({formatWalletAmount(available)})
                  </button>
                  <p className="mt-1.5 text-[11px] font-medium leading-relaxed text-muted-foreground">
                    Minimum {formatINR(minWithdrawal)} · live from cashback settings · You can withdraw up to{' '}
                    {formatWalletAmount(available)}.
                  </p>
                </div>

                {(amountError || error) && (
                  <p role="alert" className="rounded-2xl bg-rose-soft px-3.5 py-2.5 text-xs font-semibold text-rose">
                    {error || amountError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={goToPayout}
                  disabled={!eligible}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-extrabold text-card shadow-lg shadow-brand/25 transition hover:bg-brand-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Continue to Payout Method
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="mt-4 space-y-3.5">
                <div>
                  <p className={labelClass}>Choose payout method</p>
                  <div role="radiogroup" aria-label="Payout method" className="space-y-2.5">
                    {METHODS.map((item) => {
                      const Icon = item.icon
                      const selected = method === item.id
                      return (
                        <div key={item.id}>
                          <button
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => {
                              setMethod(item.id)
                              setError('')
                            }}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99]',
                              selected
                                ? 'border-brand bg-brand-soft ring-2 ring-brand/15'
                                : 'border-line bg-surface',
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                                selected ? 'bg-brand text-card' : 'bg-card text-brand-deep',
                              )}
                            >
                              <Icon aria-hidden="true" className="h-5 w-5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[13px] font-extrabold leading-snug text-foreground">
                                  {item.title}
                                </span>
                                {item.badge && (
                                  <span className="rounded-full bg-amber-soft px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-amber">
                                    {item.badge}
                                  </span>
                                )}
                              </span>
                              <span className="mt-0.5 block text-[11px] font-medium leading-relaxed text-muted-foreground">
                                {item.subtitle}
                              </span>
                            </span>
                            <span
                              className={cn(
                                'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                                selected ? 'border-brand bg-brand' : 'border-line bg-card',
                              )}
                            >
                              {selected && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-card" />}
                            </span>
                          </button>

                          {selected && (
                            <div className="mt-2.5 space-y-3 rounded-2xl border border-line/70 bg-card p-3.5">
                              {item.id === 'gpay_upi' && (
                                <div>
                                  <label htmlFor={`${id}-gpay`} className={labelClass}>
                                    UPI ID or Google Pay number
                                  </label>
                                  <input
                                    id={`${id}-gpay`}
                                    type="text"
                                    inputMode="text"
                                    autoCapitalize="none"
                                    autoComplete="off"
                                    placeholder="9876543210 or name@okhdfcbank"
                                    value={fields.gpayHandle}
                                    onChange={(event) => setField('gpayHandle', event.target.value)}
                                    className={inputClass}
                                  />
                                </div>
                              )}

                              {item.id === 'bank_transfer' && (
                                <>
                                  <div>
                                    <label htmlFor={`${id}-holder`} className={labelClass}>
                                      Account holder name
                                    </label>
                                    <input
                                      id={`${id}-holder`}
                                      type="text"
                                      autoComplete="name"
                                      placeholder="As printed on your bank account"
                                      value={fields.holderName}
                                      onChange={(event) => setField('holderName', event.target.value)}
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor={`${id}-bank`} className={labelClass}>
                                      Bank name
                                    </label>
                                    <input
                                      id={`${id}-bank`}
                                      type="text"
                                      autoComplete="organization"
                                      placeholder="HDFC Bank, SBI, ICICI…"
                                      value={fields.bankName}
                                      onChange={(event) => setField('bankName', event.target.value)}
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor={`${id}-account`} className={labelClass}>
                                      Account number
                                    </label>
                                    <input
                                      id={`${id}-account`}
                                      type="text"
                                      inputMode="numeric"
                                      autoComplete="off"
                                      placeholder="9 to 18 digits"
                                      value={fields.accountNumber}
                                      onChange={(event) =>
                                        setField('accountNumber', event.target.value.replace(/\D/g, '').slice(0, 18))
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor={`${id}-account-confirm`} className={labelClass}>
                                      Re-enter account number
                                    </label>
                                    <input
                                      id={`${id}-account-confirm`}
                                      type="text"
                                      inputMode="numeric"
                                      autoComplete="off"
                                      placeholder="Type the same account number again"
                                      value={fields.accountConfirm}
                                      onChange={(event) =>
                                        setField('accountConfirm', event.target.value.replace(/\D/g, '').slice(0, 18))
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor={`${id}-ifsc`} className={labelClass}>
                                      IFSC code
                                    </label>
                                    <input
                                      id={`${id}-ifsc`}
                                      type="text"
                                      autoCapitalize="characters"
                                      autoComplete="off"
                                      spellCheck={false}
                                      placeholder="HDFC0001234"
                                      maxLength={11}
                                      value={fields.ifsc}
                                      onChange={(event) => setField('ifsc', event.target.value.toUpperCase())}
                                      className={inputClass}
                                    />
                                  </div>
                                </>
                              )}

                              {item.id === 'phonepe_paytm' && (
                                <div>
                                  <label htmlFor={`${id}-phonepe`} className={labelClass}>
                                    PhonePe / Paytm UPI ID
                                  </label>
                                  <input
                                    id={`${id}-phonepe`}
                                    type="text"
                                    inputMode="email"
                                    autoCapitalize="none"
                                    autoComplete="off"
                                    placeholder="name@ybl or name@paytm"
                                    value={fields.phonepeUpi}
                                    onChange={(event) => setField('phonepeUpi', event.target.value)}
                                    className={inputClass}
                                  />
                                </div>
                              )}

                              {item.id === 'gift_voucher' && (
                                <>
                                  <div>
                                    <p className={labelClass}>Gift voucher brand</p>
                                    <div className="grid grid-cols-2 gap-2">
                                      {(['Amazon Pay', 'Flipkart'] as const).map((brand) => (
                                        <button
                                          key={brand}
                                          type="button"
                                          aria-pressed={fields.voucherBrand === brand}
                                          onClick={() => setField('voucherBrand', brand)}
                                          className={cn(
                                            'h-11 rounded-xl border text-xs font-extrabold transition active:scale-[0.98]',
                                            fields.voucherBrand === brand
                                              ? 'border-brand bg-brand-soft text-brand-deep'
                                              : 'border-line bg-surface text-muted-foreground',
                                          )}
                                        >
                                          {brand}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <div>
                                    <label htmlFor={`${id}-voucher-email`} className={labelClass}>
                                      Email for e-gift voucher
                                    </label>
                                    <input
                                      id={`${id}-voucher-email`}
                                      type="email"
                                      inputMode="email"
                                      autoCapitalize="none"
                                      autoComplete="email"
                                      placeholder="you@example.com"
                                      value={fields.voucherEmail}
                                      onChange={(event) => setField('voucherEmail', event.target.value)}
                                      className={inputClass}
                                    />
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                {error && (
                  <p role="alert" className="rounded-2xl bg-rose-soft px-3.5 py-2.5 text-xs font-semibold text-rose">
                    {error}
                  </p>
                )}

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setError('')
                      setStep(1)
                    }}
                    className="flex h-12 shrink-0 items-center justify-center gap-1 rounded-2xl bg-surface px-4 text-sm font-bold text-foreground transition active:scale-[0.98]"
                  >
                    <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={goToConfirm}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-extrabold text-card shadow-lg shadow-brand/25 transition hover:bg-brand-deep active:scale-[0.99]"
                  >
                    Review &amp; Confirm
                    <ChevronRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && method && (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
                <div className="rounded-2xl border border-line/70 bg-surface p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    You are withdrawing
                  </p>
                  <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight text-foreground">
                    {formatWalletAmount(amountValue)}
                  </p>
                  <dl className="mt-3 space-y-1.5 border-t border-line/70 pt-3 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Payout method</dt>
                      <dd className="text-right font-bold text-foreground">{WITHDRAWAL_METHOD_LABELS[method]}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Destination</dt>
                      <dd className="max-w-[62%] break-words text-right font-bold text-foreground">
                        {payoutResult?.destination}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Balance after withdrawal</dt>
                      <dd className="text-right font-bold text-foreground">
                        {formatWalletAmount(Math.max(0, available - amountValue))}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div>
                  <label htmlFor={`${id}-password`} className={labelClass}>
                    Confirm your Buykart password
                  </label>
                  <div className="relative">
                    <Lock
                      aria-hidden="true"
                      className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id={`${id}-password`}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your account password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value)
                        setError('')
                      }}
                      className={cn(inputClass, 'pl-11 pr-12')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-surface"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <Eye aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] font-medium leading-relaxed text-muted-foreground">
                    Required to authorise this withdrawal. Buykart never shares your password.
                  </p>
                </div>

                {error && (
                  <p role="alert" className="rounded-2xl bg-rose-soft px-3.5 py-2.5 text-xs font-semibold text-rose">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-extrabold text-card shadow-lg shadow-brand/25 transition hover:bg-brand-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving ? (
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock aria-hidden="true" className="h-4 w-4" />
                  )}
                  {saving ? 'Verifying & saving…' : `Confirm & Withdraw ${formatWalletAmount(amountValue)}`}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError('')
                    setStep(2)
                  }}
                  disabled={saving}
                  className="flex h-11 w-full items-center justify-center gap-1 rounded-2xl bg-surface text-xs font-bold text-foreground transition active:scale-[0.98] disabled:opacity-60"
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                  Back to payout method
                </button>
              </form>
            )}

            <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-[10px] font-semibold leading-relaxed text-muted-foreground">
              <Lock aria-hidden="true" className="h-3 w-3 shrink-0" />
              Encrypted end-to-end · Processed within 2 working days · Never share OTPs or PINs
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
