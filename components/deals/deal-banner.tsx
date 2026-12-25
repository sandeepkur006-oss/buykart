import Link from 'next/link'
import { ArrowRight, Flame, Gift, ShoppingBag, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

type Tone = 'emerald' | 'midnight' | 'festive'
type BannerIcon = 'flame' | 'gift' | 'trend'

const TONE_CLASSES: Record<Tone, string> = {
  emerald: 'bg-gradient-to-br from-brand via-brand-deep to-brand-night',
  midnight: 'bg-gradient-to-br from-ink via-ink-soft to-brand-night',
  festive: 'bg-gradient-to-br from-ink via-rose to-amber',
}

export function DealBanner({
  tone,
  kicker,
  title,
  highlight,
  cta,
  href,
  badge,
  icon = 'flame',
}: {
  tone: Tone
  kicker: string
  title: string
  highlight: string
  cta: string
  href: string
  badge?: string
  icon?: BannerIcon
}) {
  const Icon = icon === 'gift' ? Gift : icon === 'trend' ? TrendingUp : Flame

  return (
    <Link
      href={href}
      aria-label={`${title} — ${highlight}`}
      className={cn(
        'relative mx-4 flex min-h-[132px] items-center gap-3 overflow-hidden rounded-[1.75rem] p-4 text-background shadow-xl shadow-ink/15 transition active:scale-[0.99]',
        TONE_CLASSES[tone],
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 animate-shine bg-gradient-to-r from-transparent via-glass/25 to-transparent"
      />

      <div className="relative min-w-0 flex-1">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-glass/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] backdrop-blur-sm">
          <Icon aria-hidden="true" className="h-3 w-3" />
          {kicker}
        </p>
        <h2 className="mt-2 text-balance text-[21px] font-extrabold leading-[1.08] tracking-tight">{title}</h2>
        <p className="mt-1 text-xs font-semibold text-background/80">{highlight}</p>
        <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold">
          {cta}
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </span>
      </div>

      <div className="relative shrink-0 pr-1">
        <div className="animate-float">
          <div className="flex h-16 w-16 -rotate-6 items-center justify-center rounded-2xl border border-glass/25 bg-glass/15 shadow-lg shadow-ink/25 backdrop-blur-md">
            <ShoppingBag aria-hidden="true" className="h-7 w-7 text-background" />
          </div>
        </div>
        {badge && (
          <span className="absolute -bottom-2 left-0 -rotate-6 whitespace-nowrap rounded-xl bg-amber-soft px-2 py-1 text-xs font-black text-ink shadow-lg shadow-ink/25">
            {badge}
          </span>
        )}
      </div>
    </Link>
  )
}
