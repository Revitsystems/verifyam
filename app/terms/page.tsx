import type { Metadata } from 'next'
import { DocumentPage } from '@/components/document-page'
import { LEGAL_UPDATED, TERMS } from '@/lib/legal-content'

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'The terms that apply when you use Verifyam.',
}

export default function Page() {
  return (
    <DocumentPage
      eyebrow="Legal"
      title="Terms of Use"
      summary="The terms that apply when you check products, create an account or contact Verifyam."
      updated={LEGAL_UPDATED}
      sections={TERMS}
    />
  )
}
