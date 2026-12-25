'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Flame, Home, Search, User } from 'lucide-react'
import { useAuth } from '@/components/providers/auth-provider'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/deals', label: 'Deals', icon: Flame },
  { href: '/search', label: 'Search', icon: Search },
  { href: '/alerts', label: 'Alerts', icon: Bell },
  { href: '/profile', label: 'Profile', icon: User },
] as const

export function BottomNav() {
  const pathname = usePathname()
  const { meta } = useAuth()

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/'
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-line/70 bg-glass/85 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_32px_-24px_var(--ink)] backdrop-blur-xl"
    >
      <ul className="grid h-16 grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href)
          const Icon = item.icon
          const showDot = item.href === '/alerts' && meta.alerts.length > 0
          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className="flex flex-1 flex-col items-center justify-center gap-1 py-1.5"
              >
                <span
                  className={cn(
                    'relative flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200',
                    active ? 'bg-brand-soft text-brand-deep' : 'text-muted-foreground',
                  )}
                >
                  <Icon aria-hidden="true" className="h-[21px] w-[21px]" strokeWidth={active ? 2.4 : 2} />
                  {showDot && (
                    <span className="absolute right-3.5 top-1.5 h-2 w-2 rounded-full bg-rose ring-2 ring-brand-soft" />
                  )}
                </span>
                <span
                  className={cn(
                    'text-[11px] leading-none transition-colors',
                    active ? 'font-bold text-brand-deep' : 'font-medium text-muted-foreground',
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
