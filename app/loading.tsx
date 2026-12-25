export default function Loading() {
  return (
    <div className="space-y-4 px-4 pt-4" aria-busy="true" aria-label="Loading Buykart">
      <div className="h-[248px] animate-pulse rounded-[1.75rem] bg-surface" />
      <div className="h-40 animate-pulse rounded-[1.75rem] bg-surface" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-64 animate-pulse rounded-3xl bg-surface" />
        ))}
      </div>
    </div>
  )
}
