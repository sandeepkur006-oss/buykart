import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="pb-2" aria-busy="true" aria-label="Loading product">
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="relative -mt-5 space-y-5 rounded-t-[2rem] bg-background px-4 pt-5">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28 rounded-full" />
          <Skeleton className="h-6 w-4/5 rounded-full" />
          <Skeleton className="h-6 w-3/5 rounded-full" />
          <Skeleton className="h-4 w-40 rounded-full" />
          <Skeleton className="mt-4 h-9 w-44 rounded-full" />
        </div>
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-full rounded-full" />
          <Skeleton className="h-4 w-11/12 rounded-full" />
          <Skeleton className="h-4 w-2/3 rounded-full" />
        </div>
        <Skeleton className="h-40 w-full rounded-[1.75rem]" />
        <div className="grid grid-cols-2 gap-2.5">
          <Skeleton className="h-12 rounded-2xl" />
          <Skeleton className="h-12 rounded-2xl" />
        </div>
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full rounded-3xl" />
          ))}
        </div>
      </div>
    </div>
  )
}
