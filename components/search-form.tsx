'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SearchForm({
  className,
  placeholder = 'Search phones, fashion, beauty & more',
}: {
  className?: string
  placeholder?: string
}) {
  const router = useRouter()
  const [value, setValue] = useState('')

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const query = value.trim()
    router.push(query ? `/search?q=${encodeURIComponent(query)}` : '/search')
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={cn('relative', className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="search"
        name="q"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        aria-label="Search products across shopping apps"
        enterKeyHint="search"
        autoComplete="off"
        className="h-11 w-full rounded-full border border-line/80 bg-card pl-11 pr-4 text-sm font-medium text-foreground shadow-sm shadow-ink/5 outline-none transition placeholder:text-muted-foreground focus:border-brand focus:ring-4 focus:ring-brand/15"
      />
    </form>
  )
}
