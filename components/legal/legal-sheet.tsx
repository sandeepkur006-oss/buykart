'use client'

import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { LEGAL_DOCUMENTS } from '@/lib/legal'

export function LegalSheet({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const doc = slug ? LEGAL_DOCUMENTS[slug] : undefined
  const open = Boolean(doc)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 60)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Capture phase + stopPropagation keeps a host dialog underneath from also closing.
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      )
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown, true)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [open, onClose])

  if (!doc || typeof document === 'undefined') return null

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center">
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-sheet-title"
        tabIndex={-1}
        initial={{ y: 48, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        className="relative z-10 flex max-h-[90dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[2rem] bg-card shadow-2xl shadow-ink/30 sm:rounded-[2rem]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line/70 px-5 pb-3.5 pt-5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Buykart Legal</p>
            <h2 id="legal-sheet-title" className="mt-0.5 text-xl font-extrabold tracking-tight text-foreground">
              {doc.title}
            </h2>
            <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">Last updated {doc.updated}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={`Close ${doc.title}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-muted-foreground transition hover:text-foreground active:scale-95"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4">
          <p className="rounded-3xl border border-line/70 bg-surface/70 p-4 text-sm leading-relaxed text-foreground">
            {doc.intro}
          </p>
          <div className="mt-5 space-y-5">
            {doc.sections.map((section) => (
              <section key={section.heading}>
                <h3 className="text-base font-extrabold tracking-tight text-foreground">{section.heading}</h3>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </motion.div>
    </div>,
    document.body,
  )
}
