import Link from 'next/link'
import { ArrowLeft, SearchX } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center px-6 pb-6 pt-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-soft text-brand-deep">
        <SearchX aria-hidden="true" className="h-7 w-7" />
      </span>
      <p className="mt-6 font-serif text-5xl font-bold tracking-tight text-slate-soft">404</p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">This deal slipped away</h1>
      <p className="mt-2 max-w-[280px] text-pretty text-sm leading-relaxed text-muted-foreground">
        The page or product you were looking for is no longer available. Let&apos;s get you back to the savings.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-sm font-bold text-card shadow-lg shadow-brand/25 transition active:scale-95"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to Home
      </Link>
    </div>
  )
}
