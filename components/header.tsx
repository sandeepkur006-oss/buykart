'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Bell, Gift, Heart } from 'lucide-react'
import { useAuth } from '@/components/providers/auth-provider'
import { SearchForm } from '@/components/search-form'

export function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, meta, openLogin } = useAuth()

  const showSearchRow = pathname !== '/search' && pathname !== '/deals'

  const wishlistCount = meta.wishlist.length
  const alertCount = meta.alerts.length

  const handleRefer = () => {
    if (!user) {
      openLogin('Log in to grab your referral code and start earning rewards with friends!')
      return
    }
    router.push('/profile#refer')
  }

  const handleWishlist = () => {
    if (!user) {
      openLogin()
      return
    }
    router.push('/profile#wishlist')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-glass/60 bg-glass/75 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="flex h-14 items-center gap-2 px-4">
        <Link href="/" aria-label="Buykart home" className="flex shrink-0 items-center gap-2">
          <img
            src="/icons/splash-logo.png"
            alt=""
            className="h-8 w-8 rounded-[10px] object-cover shadow-sm shadow-ink/20 ring-1 ring-ink/5"
          />
          <span className="text-[19px] font-extrabold leading-none tracking-tight text-foreground">
            Buykart<span className="text-brand">.</span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleRefer}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-brand/25 bg-brand-soft px-2.5 text-[11px] font-bold text-brand-deep transition active:scale-95"
          >
            <Gift aria-hidden="true" className="h-3.5 w-3.5" />
            Refer &amp; Earn
          </button>

          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wishlistCount > 0 ? `Wishlist, ${wishlistCount} saved` : 'Wishlist'}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-surface active:scale-95"
          >
            <Heart aria-hidden="true" className="h-[21px] w-[21px]" />
            {wishlistCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose px-1 text-[10px] font-extrabold text-card">
                {wishlistCount > 9 ? '9+' : wishlistCount}
              </span>
            )}
          </button>

          <Link
            href="/alerts"
            aria-label={alertCount > 0 ? `Price alerts, ${alertCount} active` : 'Price alerts'}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-surface active:scale-95"
          >
            <Bell aria-hidden="true" className="h-[21px] w-[21px]" />
            {alertCount > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose ring-2 ring-glass" />
            )}
          </Link>
        </div>
      </div>

      {showSearchRow && (
        <div className="px-4 pb-3">
          <SearchForm />
        </div>
      )}
    </header>
  )
}
