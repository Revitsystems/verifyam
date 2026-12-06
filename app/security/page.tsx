import type { Metadata } from 'next'
import { DocumentPage } from '@/components/document-page'
import { LEGAL_UPDATED, SECURITY } from '@/lib/legal-content'

export const metadata: Metadata = {
  title: 'Security',
  description: 'How Verifyam protects the service, and how to report a security issue.',
}

export default function Page() {
  return (
    <DocumentPage
      eyebrow="Trust"
      title="Security"
      summary="How Verifyam protects the service, and how to report a security issue."
      updated={LEGAL_UPDATED}
      sections={SECURITY}
    />
  )
}
