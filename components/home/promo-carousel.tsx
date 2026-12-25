'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BadgePercent, ShoppingBag } from 'lucide-react'
import type { PromoBanner, PromoTheme } from '@/lib/types'
import { cn } from '@/lib/utils'

const THEME_CLASSES: Record<PromoTheme, string> = {
  emerald: 'bg-gradient-to-br from-brand via-brand-deep to-brand-night',
  midnight: 'bg-gradient-to-br from-ink via-ink-soft to-brand-night',
  festive: 'bg-gradient-to-br from-ink via-rose to-amber',
}

const BADGE_CLASSES: Record<PromoTheme, string> = {
  emerald: 'bg-amber-soft text-ink',
  midnight: 'bg-brand text-card',
  festive: 'bg-amber-soft text-ink',
}

const AUTO_ADVANCE_MS = 3800

export function PromoCarousel({ banners }: { banners: PromoBanner[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const pausedUntil = useRef(0)
  const [active, setActive] = useState(0)
  const count = banners.length

  useEffect(() => {
    if (count <= 1) return
    const timer = window.setInterval(() => {
      const scroller = scrollerRef.current
      if (!scroller || document.hidden || Date.now() < pausedUntil.current) return
      const next = (active + 1) % count
      const card = scroller.children[next] as HTMLElement | undefined
      if (!card) return
      scroller.scrollTo({
        left: card.offsetLeft - (scroller.clientWidth - card.clientWidth) / 2,
        behavior: 'smooth',
      })
      setActive(next)
    }, AUTO_ADVANCE_MS)
    return () => window.clearInterval(timer)
  }, [active, count])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    let timeout: number | undefined
    const handleScroll = () => {
      window.clearTimeout(timeout)
      timeout = window.setTimeout(() => {
        const center = scroller.scrollLeft + scroller.clientWidth / 2
        let closest = 0
        let minDistance = Number.POSITIVE_INFINITY
        Array.from(scroller.children).forEach((node, nodeIndex) => {
          const element = node as HTMLElement
          const distance = Math.abs(element.offsetLeft + element.offsetWidth / 2 - center)
          if (distance < minDistance) {
            minDistance = distance
            closest = nodeIndex
          }
        })
        setActive(closest)
      }, 90)
    }
    scroller.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      scroller.removeEventListener('scroll', handleScroll)
      window.clearTimeout(timeout)
    }
  }, [])

  if (count === 0) return null

  return (
    <section aria-label="Featured offers" className="space-y-2.5">
      <div
        ref={scrollerRef}
        onPointerDown={() => {
          pausedUntil.current = Date.now() + 5200
        }}
        onTouchStart={() => {
          pausedUntil.current = Date.now() + 5200
        }}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-pl-4 px-4 pb-1.5"
      >
        {banners.map((banner) => (
          <Link
            key={banner.id}
            href={banner.href}
            aria-label={`${banner.title} — ${banner.highlight}`}
            className={cn(
              'relative flex min-h-[184px] w-[82%] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[1.75rem] p-4 text-background shadow-xl shadow-ink/15 transition active:scale-[0.99]',
              THEME_CLASSES[banner.theme],
            )}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 animate-shine bg-gradient-to-r from-transparent via-glass/25 to-transparent"
            />

            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-background/70">
                  {banner.kicker}
                </p>
                <h3 className="mt-1.5 max-w-[185px] text-balance text-[21px] font-extrabold leading-[1.08] tracking-tight">
                  {banner.title}
                </h3>
              </div>

              <div className="relative mt-1 shrink-0 animate-float">
                <div className="flex h-14 w-14 rotate-6 items-center justify-center rounded-2xl border border-glass/30 bg-glass/15 shadow-lg shadow-ink/20 backdrop-blur-md">
                  <ShoppingBag aria-hidden="true" className="h-6 w-6 text-background" />
                </div>
                <span
                  className={cn(
                    'absolute -bottom-3 -left-5 -rotate-6 whitespace-nowrap rounded-xl px-2.5 py-1 text-[13px] font-black shadow-lg shadow-ink/30',
                    BADGE_CLASSES[banner.theme],
                  )}
                >
                  {banner.offer}
                </span>
              </div>
            </div>

            <div className="relative mt-3">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-glass/15 px-2.5 py-1 text-[11px] font-bold leading-snug text-background backdrop-blur-sm">
                <BadgePercent aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                {banner.highlight}
              </p>
              <p className="mt-1.5 text-[11px] font-medium leading-relaxed text-background/75">{banner.subtitle}</p>
              <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold">
                {banner.cta}
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {count > 1 && (
        <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
          {banners.map((banner, bannerIndex) => (
            <span
              key={banner.id}
              className={cn(
                'h-1.5 rounded-full transition-all duration-300',
                bannerIndex === active ? 'w-5 bg-brand' : 'w-1.5 bg-slate-soft/50',
              )}
            />
          ))}
        </div>
      )}
    </section>
  )
}
