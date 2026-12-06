import type { Metadata } from 'next'
import { DocumentPage } from '@/components/document-page'
import { LEGAL_UPDATED, PRIVACY } from '@/lib/legal-content'

export const metadata: Metadata = {
  title: 'Privacy Notice',
  description: 'What personal data Verifyam collects, why we use it, and your rights.',
}

export default function Page() {
  return (
    <DocumentPage
      eyebrow="Legal"
      title="Privacy Notice"
      summary="What information Verifyam collects, how we use it and how to make a privacy request."
      updated={LEGAL_UPDATED}
      sections={PRIVACY}
    />
  )
}
