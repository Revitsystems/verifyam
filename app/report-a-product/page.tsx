import type { Metadata } from 'next'
import { PageIntro, PublicShell, Section } from '@/components/public-page'
import { ReportForm } from '@/components/report-form'

export const metadata: Metadata = {
  title: 'Report a suspicious product',
  description: 'Tell Verifyam about a product with an unrecognised code, odd packaging or a safety concern.',
}

export default function ReportPage() {
  return (
    <PublicShell>
      <PageIntro
        eyebrow="Report"
        title="Report a suspicious product"
        description="If a code was not recognised, the packaging looks wrong, or the product seems different, tell us. It takes about two minutes."
      >
        <p className="max-w-2xl rounded-lg border border-destructive/40 bg-destructive/10 p-4 leading-relaxed text-foreground">
          <span className="font-semibold">If someone has been harmed,</span> stop using the product and
          contact a medical professional or emergency services first. This form is not monitored around
          the clock.
        </p>
      </PageIntro>
      <Section>
        <div className="max-w-3xl">
          <ReportForm />
        </div>
      </Section>
    </PublicShell>
  )
}
