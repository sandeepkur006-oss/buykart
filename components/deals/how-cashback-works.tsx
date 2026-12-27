import { Lock, ShieldCheck } from 'lucide-react'
import { cashbackExampleText, cashbackRuleText } from '@/lib/cashback'
import { HOW_IT_WORKS } from '@/lib/content'

export function HowCashbackWorks({ percentage, minOrder }: { percentage: number; minOrder: number }) {
  return (
    <section aria-labelledby="how-cashback-title" className="px-4">
      <div className="rounded-[1.75rem] border border-brand/20 bg-brand-soft p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="how-cashback-title" className="text-[19px] font-extrabold leading-tight tracking-tight text-foreground">
            How Buykart Cashback Works
          </h2>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[10px] font-extrabold text-brand-deep shadow-sm shadow-ink/5">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
            100% Secure &amp; Encrypted
          </span>
        </div>

        <ol className="mt-4 space-y-3">
          {HOW_IT_WORKS.map((item) => (
            <li key={item.step} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-card text-[11px] font-extrabold text-brand-deep shadow-sm shadow-ink/5">
                {item.step}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold leading-snug text-foreground">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-4 rounded-2xl bg-card/90 px-3.5 py-3">
          <p className="text-xs font-bold leading-relaxed text-foreground">{cashbackRuleText(percentage, minOrder)}</p>
          <p className="mt-1.5 text-[11px] font-semibold leading-relaxed text-muted-foreground">
            {cashbackExampleText(percentage)}
          </p>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-card/75 px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-muted-foreground">
          <Lock aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-deep" />
          <p>Buykart never asks for OTPs, PINs or card details.</p>
        </div>
      </div>
    </section>
  )
}
