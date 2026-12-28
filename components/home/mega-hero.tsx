'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { HeroBanner } from '@/lib/types'

const ROTATE_MS = 5000

/** Top Mega Hero banner: every active Admin Panel hero banner, auto-rotating. Hidden when none exist. */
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

  return (
    <section aria-label="Featured deal" className="px-3">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 210, damping: 24 }}
        className="relative w-full overflow-hidden rounded-3xl bg-ink shadow-xl shadow-ink/20"
      >
        <Link
          href={banner.href}
          aria-label={banner.title || 'Featured offer'}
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
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          {banner.title && (
            <>
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
              <div className="relative flex h-full flex-col justify-end p-5">
                <h2 className="max-w-[300px] text-balance text-[26px] font-extrabold leading-[1.05] tracking-tight text-background">
                  {banner.title}
                </h2>
                {banner.subtitle && (
                  <p className="mt-1.5 max-w-[300px] text-pretty text-[13px] leading-relaxed text-background/85">
                    {banner.subtitle}
                  </p>
                )}
              </div>
            </>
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
