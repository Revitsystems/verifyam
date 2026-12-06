import Link from 'next/link'
import type { ReactNode } from 'react'
import { PageIntro, PublicShell } from '@/components/public-page'
import { SUPPORT_EMAIL, supportMailto } from '@/lib/site'

export type DocumentSection = { id: string; title: string; body: ReactNode }

type DocumentPageProps = {
  eyebrow: string
  title: string
  summary: string
  updated: string
  sections: DocumentSection[]
}

export function DocumentPage({ eyebrow, title, summary, updated, sections }: DocumentPageProps) {
  return (
    <PublicShell>
      <PageIntro eyebrow={eyebrow} title={title} description={summary}>
        <p className="text-sm text-muted-foreground">Last updated {updated}</p>
      </PageIntro>
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="mb-2 text-sm font-semibold">On this page</h2>
          <ul className="flex flex-col">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="inline-flex min-h-9 items-center text-sm text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex max-w-3xl flex-col gap-10">
          {sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-h`} className="scroll-mt-24">
              <h2 id={`${section.id}-h`} className="mb-3 text-xl font-semibold tracking-tight">
                {section.title}
              </h2>
              <div className="flex flex-col gap-3 leading-relaxed text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground">
                {section.body}
              </div>
            </section>
          ))}
          <p className="border-t border-border pt-6 text-sm leading-relaxed text-muted-foreground">
            Questions about this page? Email{' '}
            <a href={supportMailto(title)} className="font-medium text-foreground underline underline-offset-4">
              {SUPPORT_EMAIL}
            </a>{' '}
            or{' '}
            <Link href="/contact" className="font-medium text-foreground underline underline-offset-4">
              contact support
            </Link>
            .
          </p>
        </div>
      </div>
    </PublicShell>
  )
}
