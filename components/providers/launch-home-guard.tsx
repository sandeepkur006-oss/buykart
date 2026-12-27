'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'

/**
 * An installed app can be pinned to the page it was added from (e.g. /alerts),
 * so a cold launch there would skip Home. Send that first launch back to Home
 * while the splash screen still covers the UI; in-app visits and the manifest
 * shortcuts (marked with ?src=shortcut) are left untouched.
 */
export function LaunchHomeGuard() {
  const pathname = usePathname()
  const router = useRouter()
  const checkedRef = useRef(false)

  useEffect(() => {
    if (checkedRef.current) return
    checkedRef.current = true
    if (pathname !== '/alerts') return
    if (new URLSearchParams(window.location.search).get('src') === 'shortcut') return
    router.replace('/')
  }, [pathname, router])

  return null
}
