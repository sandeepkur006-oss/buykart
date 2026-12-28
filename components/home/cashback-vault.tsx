'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { STORES, VAULT_APP_IDS } from '@/lib/stores'
import type { PartnerStore } from '@/lib/types'

const LOCAL_LOGOS: Record<string, string> = {
  amazon: '/logos/amazon.svg',
  flipkart: '/logos/flipkart.png',
  myntra: '/logos/myntra.png',
  meesho: '/logos/meesho.png',
  ajio: '/logos/ajio.png',
  shopsy: '/logos/shopsy.png',
  croma: '/logos/croma.png',
  tatacliq: '/logos/tatacliq.png',
  nykaa: '/logos/nykaa.png',
  mamaearth: '/logos/mamaearth.png',
  shyaway: '/logos/shyaway.png',
  boat: '/logos/boat.svg',
}

const FALLBACK_STORES: PartnerStore[] = VAULT_APP_IDS.map((id, index) => {
  const store = STORES[id]
  return {
    id,
    name: store.name,
    logoUrl: store.logo,
    cashbackText: 'Extra Cashback',
    affiliateUrl: store.home,
    bgColor: '',
    description: '',
    displayOrder: index,
  }
})

function normalizeName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function PartnerLogo({ store }: { store: PartnerStore }) {
  const [remoteFailed, setRemoteFailed] = useState(false)
  const [localFailed, setLocalFailed] = useState(false)
  const localLogo = LOCAL_LOGOS[normalizeName(store.name)] ?? ''
  const remote = store.logoUrl && !remoteFailed ? store.logoUrl : ''
  const local = localLogo && !localFailed ? localLogo : ''
  const src = remote || local

  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => {
          if (src === remote) setRemoteFailed(true)
          else setLocalFailed(true)
        }}
        className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(15,23,42,0.12)] transition-transform duration-200 group-hover:scale-105"
      />
    )
  }

  const initials = store.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <span
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center text-[19px] font-extrabold tracking-tight"
      style={{ color: store.bgColor || 'var(--brand-deep)' }}
    >
      {initials}
    </span>
  )
}

export function CashbackVault({ stores }: { stores: PartnerStore[] }) {
  const partners = stores.length > 0 ? stores : FALLBACK_STORES

  return (
    <section aria-labelledby="vault-title" className="px-4">
      <div className="rounded-[1.75rem] bg-gradient-to-br from-brand via-brand/40 to-brand-deep p-[1.5px] shadow-xl shadow-brand/20">
        <div className="rounded-[1.65rem] bg-gradient-to-br from-glass/95 via-glass/80 to-brand-soft/90 p-3.5 backdrop-blur-xl">
          <div className="flex flex-col items-center px-1 text-center">
            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">
              <Sparkles aria-hidden="true" className="h-3 w-3" />
              Smart Cashback Vault
            </p>
            <h2
              id="vault-title"
              className="mt-1 text-balance text-[20px] font-extrabold leading-tight tracking-tight text-foreground"
            >
              {'Shop & Earn Extra Cashback'}
            </h2>
            <p className="mt-1 text-pretty text-xs font-medium leading-relaxed text-muted-foreground">
              {'Tap Any Store • Real Cashback Tracking'}
            </p>
            <span className="relative mt-2 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand/40 bg-card/90 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-brand-deep shadow-md shadow-brand/30 backdrop-blur">
              <span aria-hidden="true" className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-pulse-soft rounded-full bg-brand" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
              </span>
              Live cashback rates
            </span>
          </div>

          <ul className="mt-4 grid grid-cols-4 gap-x-1.5 gap-y-3.5">
            {partners.map((store) => (
              <li key={store.id}>
                <motion.a
                  href={store.affiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${store.name} — ${store.cashbackText}`}
                  whileHover={{ y: -4, scale: 1.05 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center"
                >
                  <span className="relative flex h-[60px] w-[60px] items-center justify-center">
                    <PartnerLogo store={store} />
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-card opacity-0 transition group-hover:opacity-100">
                      <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                    </span>
                  </span>
                  <span className="w-full truncate text-[11px] font-bold leading-none text-foreground">
                    {store.name}
                  </span>
                  <span
                    className="mt-0.5 flex min-h-[22px] w-full items-center justify-center rounded-lg bg-brand px-1 py-1 text-[8px] font-extrabold leading-[1.15] text-card"
                    style={store.bgColor ? { backgroundColor: store.bgColor } : undefined}
                  >
                    {store.cashbackText}
                  </span>
                </motion.a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
