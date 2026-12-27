import { ShoppingBag } from 'lucide-react'

/** Shown when a Home/Deals section has no real Supabase products yet. */
export function SectionEmpty({ hint }: { hint?: string }) {
  return (
    <div className="mx-4 rounded-2xl border border-dashed border-line bg-card px-4 py-7 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
        <ShoppingBag aria-hidden="true" className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-extrabold text-foreground">New deals coming soon</p>
      <p className="mx-auto mt-1 max-w-[260px] text-pretty text-xs leading-relaxed text-muted-foreground">
        {hint ?? 'Fresh verified deals are on their way — check back shortly.'}
      </p>
    </div>
  )
}
