'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import type { HeroBanner } from '@/lib/types'
import { cn } from '@/lib/utils'

const AUTO_ADVANCE_MS = 4600

export function HeroCarousel({ banners }: { banners: HeroBanner[] }) {
  const count = banners.length
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const pausedUntil = useRef(0)
  const touchStartX = useRef<number | null>(null)

  const go = useCallback(
    (next: number) => {
      if (count === 0) return
      const resolved = ((next % count) + count) % count
      setDirection(resolved >= index ? 1 : -1)
      setIndex(resolved)
    },
    [count, index],
  )

  useEffect(() => {
    if (count <= 1) return
    const timer = window.setInterval(() => {
      if (document.hidden || Date.now() < pausedUntil.current) return
      setDirection(1)
      setIndex((previous) => (previous + 1) % count)
    }, AUTO_ADVANCE_MS)
    return () => window.clearInterval(timer)
  }, [count])

  useEffect(() => {
    if (count > 0 && index >= count) setIndex(0)
  }, [count, index])

  if (count === 0) return null
  const slide = banners[Math.min(index, count - 1)]

  return (
    <section aria-roledescription="carousel" aria-label="Featured deals" className="px-4">
      <div
        className="relative h-[248px] overflow-hidden rounded-[1.75rem] bg-ink shadow-xl shadow-ink/15"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0].clientX
          pausedUntil.current = Date.now() + 6500
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return
          const delta = event.changedTouches[0].clientX - touchStartX.current
          touchStartX.current = null
          if (Math.abs(delta) > 42) go(index + (delta < 0 ? 1 : -1))
        }}
      >
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={slide.id}
            custom={direction}
            variants={{
              enter: (dir: number) => ({ x: dir > 0 ? '102%' : '-102%' }),
              center: { x: 0 },
              exit: (dir: number) => ({ x: dir > 0 ? '-22%' : '22%', opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ x: { type: 'spring', stiffness: 250, damping: 30 }, opacity: { duration: 0.3 } }}
            className="absolute inset-0"
          >
            <Link href={slide.href} className="block h-full w-full" aria-label={`${slide.title} — ${slide.cta}`}>
              <img
                src={slide.image}
                alt={slide.title}
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-transparent to-transparent" />

              <div className="relative flex h-full flex-col justify-end p-5">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-card">
                  <Sparkles aria-hidden="true" className="h-3 w-3" />
                  {slide.badge}
                </span>
                <h2 className="mt-2.5 max-w-[245px] text-balance text-[27px] font-extrabold leading-[1.05] tracking-tight text-background">
                  {slide.title}
                </h2>
                <p className="mt-1.5 max-w-[255px] text-pretty text-[13px] leading-relaxed text-background/80">
                  {slide.subtitle}
                </p>
                <span className="mt-3.5 inline-flex h-10 w-fit items-center gap-2 rounded-full bg-card pl-4 pr-1.5 text-xs font-extrabold text-ink shadow-lg shadow-ink/25">
                  {slide.cta}
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-card">
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </span>
                </span>
              </div>
            </Link>
          </motion.div>
        </AnimatePresence>

        {count > 1 && (
          <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-ink/45 px-2 py-1.5 backdrop-blur-md">
            {banners.map((banner, slideIndex) => (
              <button
                key={banner.id}
                type="button"
                aria-label={`Go to slide ${slideIndex + 1}: ${banner.title}`}
                aria-current={slideIndex === index}
                onClick={() => {
                  pausedUntil.current = Date.now() + 6500
                  go(slideIndex)
                }}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  slideIndex === index ? 'w-5 bg-brand' : 'w-1.5 bg-background/50',
                )}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
