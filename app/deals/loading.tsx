import { ProductCardSkeleton, Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="space-y-6 pb-2 pt-3" aria-busy="true" aria-label="Loading deals">
      <div className="space-y-4">
        <div className="px-4">
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
        <div className="px-3">
          <Skeleton className="aspect-[16/10] min-h-[240px] w-full rounded-[1.75rem]" />
        </div>
        <div className="px-4">
          <Skeleton className="h-28 w-full rounded-[1.75rem]" />
        </div>
      </div>
      {Array.from({ length: 2 }).map((_, group) => (
        <div key={group} className="space-y-3">
          <div className="px-3">
            <Skeleton className="h-36 w-full rounded-[1.75rem]" />
          </div>
          <div className="grid grid-cols-2 gap-3 px-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
