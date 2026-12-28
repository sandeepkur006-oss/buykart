'use client'

import { useNetwork } from '@/components/providers/network-provider'
import type { AppSettings } from '@/lib/types'

function taglineLines(tagline: string) {
  const clean = tagline.trim()
  if (!clean) return []
  const comma = clean.indexOf(',')
  if (comma > 0 && comma < clean.length - 1) {
    return [clean.slice(0, comma + 1), clean.slice(comma + 1).trim()]
  }
  return [clean]
}

export function Footer({ settings }: { settings: AppSettings }) {
  const { isOffline } = useNetwork()
  if (isOffline) return null

  const lines = taglineLines(settings.tagline)

  return (
    <footer className="mt-10 px-6 pt-8 text-center">
      <p className="font-serif text-[34px] font-bold leading-[1.08] tracking-tight text-slate-soft">
        {lines.map((line, index) => (
          <span key={`${line}-${index}`}>
            {index > 0 && <br />}
            {line}
          </span>
        ))}
      </p>

      <div className="mt-5 flex items-center justify-center gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">Powered by</span>
        <img
          src={settings.logoUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-6 w-6 rounded-lg object-cover"
        />
        <span className="text-[15px] font-extrabold tracking-tight text-foreground">{settings.appName}</span>
      </div>

      {settings.socials.length > 0 && (
        <>
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">Follow us on</p>
          <ul className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
            {settings.socials.map((social) => (
              <li key={social.name}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${settings.appName} on ${social.name}`}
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
        </>
      )}

      <p className="mx-auto mt-6 max-w-[300px] text-[11px] leading-relaxed text-muted-foreground/80">
        {settings.appName} may earn an affiliate commission when you shop through our links. Prices are indicative and
        may change on the store page.
      </p>
    </footer>
  )
}
