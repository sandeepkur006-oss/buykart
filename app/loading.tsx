import { ProductCardSkeleton, Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="space-y-5 pb-2 pt-3" aria-busy="true" aria-label="Loading Buykart">
      <div className="space-y-4">
        <div className="px-4">
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
        <div className="px-3">
          <Skeleton className="aspect-[16/10] min-h-[240px] w-full rounded-[1.75rem]" />
        </div>
        <div className="no-scrollbar flex gap-3 overflow-hidden px-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex w-[80px] shrink-0 flex-col items-center gap-1.5">
              <Skeleton className="aspect-square w-[80px] rounded-[1.35rem]" />
              <Skeleton className="h-2.5 w-12 rounded-full" />
            </div>
          ))}
        </div>
        <div className="px-4">
          <div className="rounded-[1.75rem] border border-line/60 bg-card/80 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-3 w-32 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <div className="mt-3 flex flex-col items-center gap-2">
              <Skeleton className="h-5 w-56 rounded-full" />
              <Skeleton className="h-3 w-48 rounded-full" />
            </div>
            <div className="mt-4 grid grid-cols-4 gap-x-1.5 gap-y-3.5">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="flex flex-col items-center gap-1.5">
                  <Skeleton className="h-[60px] w-[60px] rounded-[1.2rem]" />
                  <Skeleton className="h-2.5 w-12 rounded-full" />
                  <Skeleton className="h-3.5 w-14 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-2 px-4">
          <Skeleton className="h-3 w-24 rounded-full" />
          <Skeleton className="h-6 w-36 rounded-full" />
          <Skeleton className="h-3 w-56 rounded-full" />
        </div>
        <div className="no-scrollbar flex gap-3 overflow-hidden px-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <ProductCardSkeleton key={index} className="w-[168px] shrink-0" />
          ))}
        </div>
      </div>
    </div>
  )
}
