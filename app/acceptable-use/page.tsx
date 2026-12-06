import type { Metadata } from 'next'
import { DocumentPage } from '@/components/document-page'
import { ACCEPTABLE_USE, LEGAL_UPDATED } from '@/lib/legal-content'

export const metadata: Metadata = {
  title: 'Acceptable Use Policy',
  description: 'Rules for using Verifyam safely and fairly.',
}

export default function Page() {
  return (
    <DocumentPage
      eyebrow="Legal"
      title="Acceptable Use Policy"
      summary="How Verifyam may be used, and activity that is not permitted."
      updated={LEGAL_UPDATED}
      sections={ACCEPTABLE_USE}
    />
  )
}
