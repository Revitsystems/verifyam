import type { Metadata } from 'next'
import { DocumentPage } from '@/components/document-page'
import { LEGAL_UPDATED, MANUFACTURER_TERMS } from '@/lib/legal-content'

export const metadata: Metadata = {
  title: 'Manufacturer Agreement',
  description: 'Responsibilities for manufacturers registering products on Verifyam.',
}

export default function Page() {
  return (
    <DocumentPage
      eyebrow="Legal"
      title="Manufacturer Agreement"
      summary="Responsibilities for businesses that register products and issue verification codes on Verifyam."
      updated={LEGAL_UPDATED}
      sections={MANUFACTURER_TERMS}
    />
  )
}
