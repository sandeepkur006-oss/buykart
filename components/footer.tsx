'use client'

import { useNetwork } from '@/components/providers/network-provider'
import { useSettings } from '@/components/providers/settings-provider'
import { cashbackRuleText } from '@/lib/cashback'

export function Footer() {
  const { isOffline } = useNetwork()
  const { settings, cashback } = useSettings()
  const { socials, appName, logoUrl, tagline } = settings
  if (isOffline) return null

  return (
    <footer className="mt-10 px-6 pt-8 text-center">
      {tagline && (
        <p className="text-balance font-serif text-[34px] font-bold leading-[1.08] tracking-tight text-slate-soft">
          {tagline}
        </p>
      )}

      <div className="mt-5 flex items-center justify-center gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">Powered by</span>
        <img src={logoUrl} alt="" loading="lazy" decoding="async" className="h-6 w-6 rounded-lg object-cover" />
        <span className="text-[15px] font-extrabold tracking-tight text-foreground">{appName}</span>
      </div>

      <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">Follow us on</p>
      <ul className="mt-3 flex items-center justify-center gap-2.5">
        {socials.map((social) => (
          <li key={social.name}>
            <a
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Buykart on ${social.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink transition hover:bg-brand active:scale-95"
            >
              <img
                src={social.icon}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-[15px] w-[15px] object-contain brightness-0 invert"
              />
            </a>
          </li>
        ))}
      </ul>

      <p className="mx-auto mt-6 max-w-[300px] text-[11px] leading-relaxed text-muted-foreground/80">
        {appName} may earn an affiliate commission when you shop through our links. {cashbackRuleText(cashback.userCashbackPercentage, cashback.minOrderForCashback)} Prices are indicative and may change on the store page.
      </p>
    </footer>
  )
}
