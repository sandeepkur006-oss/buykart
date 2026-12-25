import { ArrowUpRight } from 'lucide-react'
import { STORES, VAULT_APP_IDS } from '@/lib/stores'

export function CashbackVault() {
  const apps = VAULT_APP_IDS.map((id) => STORES[id])

  return (
    <section aria-labelledby="vault-title" className="px-4">
      <div className="rounded-[1.75rem] border border-line/70 bg-card p-3.5 shadow-sm shadow-ink/5">
        <div className="flex items-start justify-between gap-3 px-1">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Smart Cashback Vault</p>
            <h2 id="vault-title" className="mt-1 text-[20px] font-extrabold leading-tight tracking-tight text-foreground">
              Extra cashback on 12 top apps
            </h2>
            <p className="mt-1 text-xs font-medium leading-relaxed text-muted-foreground">
              Tap any app to shop directly &amp; earn on top of store offers.
            </p>
          </div>
        </div>

        <ul className="mt-4 grid grid-cols-4 gap-x-1.5 gap-y-3.5">
          {apps.map((app) => (
            <li key={app.id}>
              <a
                href={app.home}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${app.name} app — ${app.vaultBadge} cashback`}
                className="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition active:scale-95"
              >
                <span className="relative flex h-[58px] w-[58px] items-center justify-center rounded-[1.15rem] border border-line/70 bg-glass p-2.5 shadow-sm shadow-ink/5 transition duration-200 group-hover:-translate-y-0.5 group-hover:border-brand/40 group-hover:shadow-md group-hover:shadow-brand/10">
                  <img src={app.logo} alt={`${app.name} logo`} loading="lazy" className="h-full w-full object-contain" />
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-card opacity-0 transition group-hover:opacity-100">
                    <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                  </span>
                </span>
                <span className="w-full truncate text-[11px] font-bold leading-none text-foreground">{app.name}</span>
                <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-brand-deep">
                  {app.vaultBadge}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
