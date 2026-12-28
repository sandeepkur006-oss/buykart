'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Flame,
  Gift,
  Headphones,
  Percent,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  Watch,
} from 'lucide-react'
import type { PromoBanner } from '@/lib/types'

const FLYING_ITEMS = [
  { Icon: Shirt, top: '12%', left: '56%', size: 34, delay: 0, drift: 10, spin: 14, blur: false },
  { Icon: Smartphone, top: '44%', left: '70%', size: 40, delay: 0.6, drift: 14, spin: -12, blur: false },
  { Icon: Headphones, top: '8%', left: '80%', size: 30, delay: 1.1, drift: 9, spin: 10, blur: false },
  { Icon: Watch, top: '58%', left: '88%', size: 28, delay: 0.3, drift: 12, spin: -16, blur: false },
  { Icon: Gift, top: '20%', left: '94%', size: 24, delay: 1.5, drift: 8, spin: 18, blur: true },
  { Icon: ShoppingBag, top: '70%', left: '54%', size: 32, delay: 0.9, drift: 11, spin: 12, blur: false },
  { Icon: Tag, top: '34%', left: '48%', size: 22, delay: 1.7, drift: 7, spin: -20, blur: true },
  { Icon: Percent, top: '78%', left: '76%', size: 26, delay: 0.2, drift: 10, spin: 8, blur: true },
]

/** Hot Deals banner: bespoke animated design, or the Admin Panel artwork when one is uploaded. */
export function HotDealsBanner({ banner }: { banner: PromoBanner }) {
  if (banner.image) {
    return (
      <div className="px-3">
        <Link
          href={banner.href}
          aria-label={banner.title || 'Hot deals'}
          className="relative block aspect-[16/9] min-h-[260px] w-full overflow-hidden rounded-2xl bg-ink shadow-xl shadow-ink/15 transition active:scale-[0.99]"
        >
          <img
            src={banner.image}
            alt={banner.title}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </Link>
      </div>
    )
  }

  return (
    <div className="px-3">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <Link
          href={banner.href}
          aria-label="Best Deals For You — Shop Hot Deals"
          className="relative block min-h-[240px] w-full overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-ink via-brand-deep to-brand-night p-5 text-background shadow-2xl shadow-ink/25 transition active:scale-[0.99]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand/35 blur-3xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-amber/20 blur-3xl"
          />

          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-glass/20 to-transparent"
            animate={{ x: ['0%', '320%'] }}
            transition={{ duration: 3.6, repeat: Infinity, repeatDelay: 1.8, ease: 'easeInOut' }}
          />

          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {FLYING_ITEMS.map(({ Icon, top, left, size, delay, drift, spin, blur }, i) => (
              <motion.span
                key={i}
                className="absolute flex items-center justify-center rounded-2xl border border-glass/25 bg-glass/15 shadow-lg shadow-ink/25 backdrop-blur-sm"
                style={{ top, left, width: size + 18, height: size + 18, rotate: spin, filter: blur ? 'blur(0.6px)' : undefined }}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{
                  opacity: [0, 0.9, 0.9, 0],
                  y: [drift, -drift, drift],
                  x: [0, drift * 0.6, 0],
                  rotate: [spin, spin + 12, spin],
                }}
                transition={{
                  y: { duration: 4.2 + i * 0.35, repeat: Infinity, ease: 'easeInOut', delay },
                  x: { duration: 5 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay },
                  rotate: { duration: 5.4 + i * 0.25, repeat: Infinity, ease: 'easeInOut', delay },
                  opacity: { duration: 4.2 + i * 0.35, repeat: Infinity, ease: 'easeInOut', delay, times: [0, 0.2, 0.75, 1] },
                  scale: { duration: 0.5, delay, ease: 'backOut' },
                }}
              >
                <Icon width={size * 0.55} height={size * 0.55} className="text-background/90" strokeWidth={1.8} />
              </motion.span>
            ))}
          </div>

          <div className="relative flex h-full min-h-[200px] max-w-[62%] flex-col justify-end">
            <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-soft px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink">
              <Flame aria-hidden="true" className="h-3 w-3" />
              {banner.kicker || 'Aaj Ke Dhamaka'}
            </p>

            <h2 className="mt-3 text-balance text-[30px] font-extrabold leading-[1.02] tracking-tight">
              Best Deals{' '}
              <span className="relative inline-block text-amber-soft">
                For You
                <motion.span
                  aria-hidden="true"
                  className="absolute -bottom-1 left-0 h-1 w-full origin-left rounded-full bg-amber-soft/80"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            </h2>

            <p className="mt-3 text-pretty text-[12px] font-medium leading-relaxed text-background/80">
              {banner.highlight || 'Lowest prices across 8 apps + real cashback'}
            </p>

            <motion.span
              className="mt-4 inline-flex h-10 w-fit items-center gap-1.5 rounded-full bg-background px-4 text-xs font-extrabold text-ink shadow-lg shadow-ink/30"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              {banner.cta || 'Shop Hot Deals'}
              <motion.span
                aria-hidden="true"
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.span>
            </motion.span>

          </div>
        </Link>
      </motion.div>
    </div>
  )
}
