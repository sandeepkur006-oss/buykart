'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import type { HeroBanner } from '@/lib/types'

const ROTATE_MS = 5000

/** Top Mega Hero: curated Buykart banners, replaced by Admin Panel hero banners when present. */
export function MegaHero({ banners }: { banners: HeroBanner[] }) {
  const [index, setIndex] = useState(0)
  const count = banners.length

  useEffect(() => {
    if (count < 2) return
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [count])

  if (count === 0) return null
  const banner = banners[index % count]
  const isCurated = banner.source === 'curated'
  const hasText = isCurated || Boolean(banner.title)

  return (
    <section aria-label="Featured deal" className="px-3">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 210, damping: 24 }}
        className="relative overflow-hidden rounded-3xl bg-ink shadow-xl shadow-ink/20"
      >
        <Link
          href={banner.href}
          aria-label={`${banner.title} — ${banner.cta || 'Shop now'}`}
          className="relative block aspect-[16/10] min-h-[300px] w-full"
        >
          <img
            key={banner.id}
            src={banner.image}
            alt={banner.title}
            draggable={false}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className={`absolute inset-0 h-full w-full object-cover ${isCurated ? 'object-center' : 'object-left'}`}
          />

          {isCurated && (
            <>
              <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-transparent to-transparent" />
            </>
          )}
          {!isCurated && hasText && (
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
          )}

          {hasText && (
            <div className="relative flex h-full flex-col justify-end p-5">
              {banner.badge && isCurated && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-card">
                  <Sparkles aria-hidden="true" className="h-3 w-3" />
                  {banner.badge}
                </span>
              )}
              <h2 className="mt-2.5 max-w-[275px] text-balance text-[30px] font-extrabold leading-[1.05] tracking-tight text-background">
                {banner.title}
              </h2>
              {banner.subtitle && (
                <p className="mt-1.5 max-w-[280px] text-pretty text-[13px] leading-relaxed text-background/80">
                  {banner.subtitle}
                </p>
              )}
              {isCurated && banner.cta && (
                <span className="mt-3.5 inline-flex h-10 w-fit items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-extrabold text-card shadow-lg shadow-brand/30">
                  {banner.cta}
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          )}
        </Link>

        {count > 1 && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {banners.map((item, dot) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show banner ${dot + 1}`}
                aria-current={dot === index}
                onClick={() => setIndex(dot)}
                className={`h-1.5 rounded-full transition-all ${dot === index ? 'w-5 bg-background' : 'w-1.5 bg-background/50'}`}
              />
            ))}
          </div>
        )}
      </motion.div>
    </section>
  )
}
