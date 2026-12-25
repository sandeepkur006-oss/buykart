import Link from 'next/link'
import { SmartImage } from '@/components/ui/smart-image'
import { CATEGORY_TILES } from '@/lib/content'

export function CategoryScroller() {
  return (
    <section aria-labelledby="category-scroller-title">
      <h2 id="category-scroller-title" className="sr-only">
        Shop by category
      </h2>
      <ul className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1">
        {CATEGORY_TILES.map((tile) => (
          <li key={tile.id} className="shrink-0 snap-start">
            <Link
              href={tile.href}
              className="group flex w-[80px] flex-col items-center gap-1.5 text-center"
            >
              <span className="relative block overflow-hidden rounded-[1.35rem] border border-line/70 bg-surface shadow-sm shadow-ink/5 transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:shadow-ink/10 group-active:scale-95">
                <SmartImage
                  src={tile.image}
                  alt=""
                  className="aspect-square w-[80px] object-cover"
                />
              </span>
              <span className="truncate text-[11px] font-bold leading-none text-foreground">{tile.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
