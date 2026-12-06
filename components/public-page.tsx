import type { ReactNode } from 'react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}

type PageIntroProps = {
  eyebrow?: string
  title: string
  description?: ReactNode
  children?: ReactNode
}

export function PageIntro({ eyebrow, title, description, children }: PageIntroProps) {
  return (
    <div className="border-b border-border bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-12 md:py-16">
        {eyebrow && (
          <p className="text-sm font-medium text-primary">{eyebrow}</p>
        )}
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-balance md:text-4xl">{title}</h1>
        {description && (
          <p className="max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">{description}</p>
        )}
        {children}
      </div>
    </div>
  )
}

export function Section({
  id,
  title,
  description,
  children,
  className = '',
}: {
  id?: string
  title?: string
  description?: ReactNode
  children: ReactNode
  className?: string
}) {
  const headingId = id ? `${id}-heading` : undefined
  return (
    <section id={id} aria-labelledby={title ? headingId : undefined} className={className}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-12">
        {title && (
          <div className="flex flex-col gap-2">
            <h2 id={headingId} className="text-2xl font-semibold tracking-tight text-balance">
              {title}
            </h2>
            {description && (
              <p className="max-w-2xl leading-relaxed text-pretty text-muted-foreground">{description}</p>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}
