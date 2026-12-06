import type { Metadata } from 'next'
import { FaqList } from '@/components/faq-list'
import { PageIntro, PublicShell, Section } from '@/components/public-page'
import { FAQ_GROUPS } from '@/lib/faq'

export const metadata: Metadata = {
  title: 'Frequently asked questions',
  description: 'Answers to common questions about checking products with Verifyam.',
}

export default function FaqPage() {
  return (
    <PublicShell>
      <PageIntro eyebrow="Help" title="Frequently asked questions" />
      {FAQ_GROUPS.map((group) => (
        <Section key={group.id} id={group.id} title={group.title}>
          <FaqList items={group.items} />
        </Section>
      ))}
    </PublicShell>
  )
}
