import { BookOpen, Flag, LifeBuoy, ShieldQuestion } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { FaqList } from '@/components/faq-list'
import { PageIntro, PublicShell, Section } from '@/components/public-page'
import { FAQ_GROUPS } from '@/lib/faq'

export const metadata: Metadata = {
  title: 'Help centre',
  description: 'Get help checking a product, understanding results, or using Verifyam as a manufacturer.',
}

const TASKS = [
  { href: '/how-it-works#results', icon: BookOpen, title: 'Understand my result', body: 'What each result means and what to do next.' },
  { href: '/report-a-product', icon: Flag, title: 'Report a product', body: 'Tell us about a suspicious or unsafe product.' },
  { href: '/verification-disclaimer', icon: ShieldQuestion, title: 'Limits of a check', body: 'What Verifyam can and cannot confirm.' },
  { href: '/contact', icon: LifeBuoy, title: 'Contact support', body: 'Call, WhatsApp, email or send a message.' },
]

export default function HelpPage() {
  const manufacturers = FAQ_GROUPS.find((group) => group.id === 'manufacturers')
  const consumers = FAQ_GROUPS.filter((group) => group.id !== 'manufacturers').flatMap((group) => group.items)

  return (
    <PublicShell>
      <PageIntro eyebrow="Help centre" title="How can we help?" description="Choose what you need, or browse common questions below." />
      <Section>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TASKS.map((task) => (
            <li key={task.href}>
              <Link href={task.href} className="flex h-full flex-col gap-2 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary">
                <task.icon aria-hidden="true" className="size-6 text-primary" />
                <span className="font-semibold">{task.title}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">{task.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="consumers" title="Checking products" className="border-t border-border">
        <FaqList items={consumers} />
      </Section>
      {manufacturers && (
        <Section id="manufacturers" title="Manufacturer documentation">
          <FaqList items={manufacturers.items} />
          <Link href="/manufacturer-terms" className="self-start font-medium text-primary underline underline-offset-4">
            Read the Manufacturer Agreement
          </Link>
        </Section>
      )}
    </PublicShell>
  )
}
