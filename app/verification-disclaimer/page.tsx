import type { Metadata } from 'next'
import { DocumentPage } from '@/components/document-page'
import { LEGAL_UPDATED, VERIFICATION_LIMITS } from '@/lib/legal-content'

export const metadata: Metadata = {
  title: 'Verification Limitations',
  description: 'What a Verifyam product check can and cannot tell you.',
}

export default function Page() {
  return (
    <DocumentPage
      eyebrow="Trust"
      title="Verification Limitations"
      summary="What a Verifyam result means, what it does not cover, and what to check yourself."
      updated={LEGAL_UPDATED}
      sections={VERIFICATION_LIMITS}
    />
  )
}
