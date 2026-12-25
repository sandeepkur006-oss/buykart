import { ProductCardSkeleton, Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="pb-2" aria-busy="true" aria-label="Loading search">
      <div className="border-b border-line/60 px-4 pb-3 pt-3">
        <Skeleton className="h-12 w-full rounded-full" />
        <div className="mt-3 flex gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </div>
      <div className="space-y-4 px-4 pt-4">
        <div className="flex gap-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-20 shrink-0 rounded-full" />
          ))}
        </div>
        <Skeleton className="h-4 w-44 rounded-full" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  )
}
