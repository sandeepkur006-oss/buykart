import Link from 'next/link'
import type { PromoBanner } from '@/lib/types'

/** Category / Deals banner: Admin Panel artwork, slightly smaller than the top hero banner. */
export function DealBanner({ banner }: { banner: PromoBanner }) {
  return (
    <div className="px-3">
      <Link
        href={banner.href}
        aria-label={banner.title || 'Buykart offer'}
        className="relative block aspect-[16/9] min-h-[250px] w-full overflow-hidden rounded-2xl bg-ink shadow-xl shadow-ink/15 transition active:scale-[0.99]"
      >
        <img
          src={banner.image}
          alt={banner.title}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {banner.title && (
          <>
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <h2 className="max-w-[300px] text-balance text-[22px] font-extrabold leading-[1.08] tracking-tight text-background">
                {banner.title}
              </h2>
              {banner.subtitle && <p className="mt-1 text-xs font-semibold text-background/85">{banner.subtitle}</p>}
            </div>
          </>
        )}
      </Link>
    </div>
  )
}
