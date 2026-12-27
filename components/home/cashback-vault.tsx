'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { StoreLogo } from '@/components/store-logo'
import { STORES, VAULT_APP_IDS } from '@/lib/stores'

/** Store tiles always advertise plain "Extra Cashback" — never a misleading 40% badge. */
const VAULT_BADGE = 'Extra Cashback'

function badgeLabel() {
  return VAULT_BADGE
}

export function CashbackVault() {
  const apps = VAULT_APP_IDS.map((id) => STORES[id])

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
            {apps.map((app) => (
              <li key={app.id}>
                <motion.a
                  href={app.home}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${app.name} app — ${badgeLabel()}`}
                  whileHover={{ y: -4, scale: 1.05 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center"
                >
                  <span className="relative flex h-[60px] w-[60px] items-center justify-center">
                    <StoreLogo
                      store={app}
                      className="h-full w-full drop-shadow-[0_4px_10px_rgba(15,23,42,0.12)] transition-transform duration-200 group-hover:scale-105"
                    />
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-card opacity-0 transition group-hover:opacity-100">
                      <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                    </span>
                  </span>
                  <span className="w-full truncate text-[11px] font-bold leading-none text-foreground">
                    {app.name}
                  </span>
                  <span className="whitespace-nowrap rounded-full bg-brand px-1 py-0.5 text-[8px] font-extrabold leading-none tracking-tight text-card">
                    {badgeLabel()}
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
