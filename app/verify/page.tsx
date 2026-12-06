import type { Metadata } from 'next'
import { PublicShell, Section } from '@/components/public-page'
import { VerificationChecker } from '@/components/verification-checker'

export const metadata: Metadata = {
  title: 'Verify a product | Verifyam',
  robots: { index: false, follow: false },
}

export default function VerifyPage() {
  return (
    <PublicShell>
      <Section title="Verify a product" className="mx-auto w-full max-w-3xl">
        <p className="leading-relaxed text-muted-foreground">
          Check whether the code on this product matches a record registered with Verifyam or a NAFDAC Registration Number.
        </p>
        <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
          <VerificationChecker />
        </div>
      </Section>
    </PublicShell>
  )
}
