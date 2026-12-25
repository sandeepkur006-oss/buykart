import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  href,
  actionLabel = 'View all',
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  href?: string
  actionLabel?: string
}) {
  return (
    <div className="flex items-end justify-between gap-3 px-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">{eyebrow}</p>
        )}
        <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-foreground">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs font-medium text-muted-foreground">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface px-3 py-1.5 text-[11px] font-bold text-foreground transition hover:bg-brand-soft hover:text-brand-deep"
        >
          {actionLabel}
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  )
}
