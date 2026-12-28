import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { getCashbackSettings } from '@/lib/data'
import { LEGAL_DOCUMENTS, resolveLegalDocument } from '@/lib/legal'

export const revalidate = 300

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const doc = LEGAL_DOCUMENTS[slug]
  return { title: doc ? doc.title : 'Legal', description: doc?.intro }
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [settings] = await Promise.all([getCashbackSettings()])
  const doc = resolveLegalDocument(slug, settings)
  if (!doc) notFound()

  return (
    <article className="px-4 pb-4 pt-4">
      <Link
        href="/profile"
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-3.5 text-xs font-bold text-foreground transition active:scale-95"
      >
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        Back to profile
      </Link>

      <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">Buykart Legal</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight text-foreground">{doc.title}</h1>
      <p className="mt-1 text-xs font-medium text-muted-foreground">Last updated {doc.updated}</p>

      <p className="mt-4 rounded-3xl border border-line/70 bg-card p-4 text-sm leading-relaxed text-foreground shadow-sm shadow-ink/5">
        {doc.intro}
      </p>

      <div className="mt-5 space-y-5">
        {doc.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-base font-extrabold tracking-tight text-foreground">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </article>
  )
}
