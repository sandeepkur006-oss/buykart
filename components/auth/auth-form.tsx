'use client'

import { useCallback, useId, useState } from 'react'
import { CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { LegalSheet } from '@/components/legal/legal-sheet'
import { useToast } from '@/components/providers/toast-provider'
import { cn } from '@/lib/utils'

type Mode = 'login' | 'signup'

const AGREEMENT_ERROR = 'Please agree to the Privacy Policy and Terms & Conditions to continue.'

function friendlyAuthError(message: string) {
  const value = message.toLowerCase()
  if (value.includes('invalid login credentials')) return 'Incorrect email or password. Please try again.'
  if (value.includes('email not confirmed')) return 'Please confirm your email first — check your inbox for the link.'
  if (value.includes('already registered') || value.includes('already been registered'))
    return 'This email is already registered. Try logging in instead.'
  if (value.includes('rate limit') || value.includes('too many')) return 'Too many attempts. Please wait a minute and try again.'
  if (value.includes('signups not allowed') || value.includes('signup is disabled'))
    return 'New sign-ups are paused right now. Please try again later.'
  if (value.includes('password')) return 'Password must be at least 6 characters long.'
  if (value.includes('invalid email') || value.includes('unable to validate email'))
    return 'Please enter a valid email address.'
  if (value.includes('fetch') || value.includes('network')) return 'Network issue — check your connection and try again.'
  return 'Something went wrong. Please try again.'
}

export function AuthForm({
  onSuccess,
  initialMode = 'login',
}: {
  onSuccess?: () => void
  initialMode?: Mode
}) {
  const id = useId()
  const { toast } = useToast()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [legalSlug, setLegalSlug] = useState<string | null>(null)
  const closeLegal = useCallback(() => setLegalSlug(null), [])

  const switchMode = (next: Mode) => {
    setMode(next)
    setError('')
    setNotice('')
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')

    if (!agreed) {
      setError(AGREEMENT_ERROR)
      return
    }

    const cleanEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    setLoading(true)
    const supabase = getSupabaseBrowserClient()
    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
        if (signInError) {
          setError(friendlyAuthError(signInError.message))
          return
        }
        toast('Welcome back to Buykart!', 'success')
        onSuccess?.()
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              buykart: {
                wishlist: [],
                alerts: [],
                clickouts: [],
                walletAvailable: 0,
                withdrawals: [],
                notifications: true,
              },
            },
          },
        })
        if (signUpError) {
          setError(friendlyAuthError(signUpError.message))
          return
        }
        if (data.session) {
          toast('Account created — welcome to Buykart!', 'success')
          onSuccess?.()
        } else {
          setNotice("Almost there! We've sent a confirmation link to your email. Confirm it, then log in.")
          setMode('login')
          setPassword('')
        }
      }
    } catch {
      setError('Something went wrong. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'h-12 w-full rounded-2xl border border-line bg-surface pl-11 pr-4 text-sm font-medium text-foreground outline-none transition placeholder:text-slate-soft focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/15'

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      <div className="grid grid-cols-2 gap-1 rounded-full bg-surface p-1" role="tablist" aria-label="Log in or sign up">
        {(['login', 'signup'] as Mode[]).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={mode === item}
            onClick={() => switchMode(item)}
            className={cn(
              'h-10 rounded-full text-sm font-bold transition-all duration-200',
              mode === item ? 'bg-card text-foreground shadow-sm shadow-ink/10' : 'text-muted-foreground',
            )}
          >
            {item === 'login' ? 'Log In' : 'Sign Up'}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor={`${id}-email`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Email address
        </label>
        <div className="relative">
          <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-password`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Password
        </label>
        <div className="relative">
          <Lock aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id={`${id}-password`}
            type={showPassword ? 'text' : 'password'}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 6 characters'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={cn(inputClass, 'pr-12')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-surface"
          >
            {showPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <label
        htmlFor={`${id}-agree`}
        className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted-foreground"
      >
        <input
          id={`${id}-agree`}
          type="checkbox"
          required
          checked={agreed}
          aria-describedby={error === AGREEMENT_ERROR ? `${id}-agreement-error` : undefined}
          onChange={(event) => {
            setAgreed(event.target.checked)
            if (event.target.checked) setError((current) => (current === AGREEMENT_ERROR ? '' : current))
          }}
          className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
        />
        <span>
          I agree to Buykart&apos;s{' '}
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              setLegalSlug('privacy')
            }}
            className="inline font-bold text-brand-deep underline decoration-2 underline-offset-2 transition hover:text-brand-night"
          >
            Privacy Policy
          </button>{' '}
          and{' '}
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              setLegalSlug('terms')
            }}
            className="inline font-bold text-brand-deep underline decoration-2 underline-offset-2 transition hover:text-brand-night"
          >
            Terms &amp; Conditions
          </button>
        </span>
      </label>

      {notice && (
        <p role="status" className="flex items-start gap-2 rounded-2xl bg-brand-soft px-3.5 py-3 text-xs font-semibold leading-relaxed text-brand-deep">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          {notice}
        </p>
      )}

      {error && (
        <p
          id={`${id}-agreement-error`}
          role="alert"
          className="rounded-2xl bg-rose-soft px-3.5 py-3 text-xs font-semibold leading-relaxed text-rose"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        aria-disabled={loading || !agreed}
        onClick={(event) => {
          if (agreed) return
          event.preventDefault()
          setError(AGREEMENT_ERROR)
        }}
        className={cn(
          'flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-card shadow-lg shadow-brand/25 transition',
          loading || !agreed
            ? 'cursor-not-allowed opacity-50 shadow-none'
            : 'hover:bg-brand-deep active:scale-[0.99]',
        )}
      >
        {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
        {loading ? (mode === 'login' ? 'Logging in…' : 'Creating account…') : mode === 'login' ? 'Log In' : 'Sign Up'}
      </button>

      <p className="pt-1 text-center text-xs font-medium text-muted-foreground">
        {mode === 'login' ? 'New to Buykart?' : 'Already have an account?'}{' '}
        <button
          type="button"
          onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
          className="font-bold text-brand-deep underline underline-offset-2"
        >
          {mode === 'login' ? 'Create an account' : 'Log in instead'}
        </button>
      </p>

      <LegalSheet slug={legalSlug} onClose={closeLegal} />
    </form>
  )
}
