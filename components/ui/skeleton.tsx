import { cn } from '@/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-shimmer rounded-2xl bg-[linear-gradient(90deg,var(--surface)_25%,var(--card)_50%,var(--surface)_75%)] bg-[length:200%_100%]',
        className,
      )}
    />
  )
}

export function ProductCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-2 rounded-3xl border border-line/60 bg-card p-2.5', className)}>
      <Skeleton className="aspect-square w-full rounded-2xl" />
      <Skeleton className="h-2.5 w-16 rounded-full" />
      <Skeleton className="h-4 w-full rounded-full" />
      <Skeleton className="h-4 w-2/3 rounded-full" />
      <Skeleton className="h-5 w-24 rounded-full" />
    </div>
  )
}
