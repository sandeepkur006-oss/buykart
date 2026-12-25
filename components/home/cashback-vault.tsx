'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { STORES, VAULT_APP_IDS } from '@/lib/stores'

function badgeLabel(badge: string) {
  return badge.includes('%') ? `${badge} CB` : badge
}

export function CashbackVault() {
  const apps = VAULT_APP_IDS.map((id) => STORES[id])

  return (
    <section aria-labelledby="vault-title" className="px-4">
      <div className="rounded-[1.75rem] bg-gradient-to-br from-brand via-brand/40 to-brand-deep p-[1.5px] shadow-xl shadow-brand/20">
        <div className="rounded-[1.65rem] bg-gradient-to-br from-glass/95 via-glass/80 to-brand-soft/90 p-3.5 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-3 px-1">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">
                <Sparkles aria-hidden="true" className="h-3 w-3" />
                Smart Cashback Vault
              </p>
              <h2
                id="vault-title"
                className="mt-1 text-balance text-[20px] font-extrabold leading-tight tracking-tight text-foreground"
              >
                Extra cashback on 12 top apps
              </h2>
              <p className="mt-1 text-xs font-medium leading-relaxed text-muted-foreground">
                Tap any app to shop directly &amp; earn on top of store offers.
              </p>
            </div>

            <span className="relative inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand/40 bg-card/90 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-brand-deep shadow-md shadow-brand/30 backdrop-blur">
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
                  aria-label={`Open ${app.name} app — ${badgeLabel(app.vaultBadge)}`}
                  whileHover={{ y: -4, scale: 1.05 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center"
                >
                  <span className="relative flex h-[60px] w-[60px] items-center justify-center rounded-[1.2rem] border border-line/70 bg-card p-2.5 shadow-md shadow-ink/10 transition-shadow duration-200 group-hover:shadow-lg group-hover:shadow-brand/25">
                    <img
                      src={app.logo}
                      alt={`${app.name} logo`}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-card opacity-0 transition group-hover:opacity-100">
                      <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                    </span>
                  </span>
                  <span className="w-full truncate text-[11px] font-bold leading-none text-foreground">
                    {app.name}
                  </span>
                  <span className="rounded-full bg-brand px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-card">
                    {badgeLabel(app.vaultBadge)}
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
