import { BarChart3, ClipboardList, OctagonAlert, QrCode } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageIntro, PublicShell, Section } from '@/components/public-page'
import { SUPPORT_PHONE_DISPLAY, SUPPORT_PHONE_HREF } from '@/lib/site'

export const metadata: Metadata = {
  title: 'For manufacturers',
  description: 'Register products, issue verification codes and see where your products are checked.',
}

const FEATURES = [
  { icon: ClipboardList, title: 'Register products and batches', body: 'Add each product with its SKU, batch, GTIN, and optional NAFDAC Reg. No. so buyers see accurate details.' },
  { icon: QrCode, title: 'Print verification codes', body: 'Download a QR code and text code for every registered product, ready for your labels.' },
  { icon: OctagonAlert, title: 'Recall or flag instantly', body: 'Change a product’s status and every new check shows the warning straight away.' },
  { icon: BarChart3, title: 'Collaborate with role-based access', body: 'Invite team members into your isolated organisation with least-privilege roles.' },
]

export default function ManufacturersPage() {
  return (
    <PublicShell>
      <PageIntro
        eyebrow="For manufacturers"
        title="Give buyers a reliable way to check your products"
        description="Verifyam lets your customers confirm a product came from you, and gives you early warning when copies appear."
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="#apply"
            className="inline-flex min-h-12 items-center justify-center rounded-md bg-primary px-6 font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Apply as a manufacturer
          </Link>
          <Link
            href="/admin/sign-in"
            className="inline-flex min-h-12 items-center justify-center rounded-md border border-border bg-background px-6 font-medium text-foreground transition-colors hover:bg-secondary"
          >
            Manufacturer sign in
          </Link>
        </div>
      </PageIntro>

      <Section id="features" title="What you get">
        <ul className="grid gap-4 md:grid-cols-2">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="flex gap-4 rounded-xl border border-border bg-card p-5">
              <feature.icon aria-hidden="true" className="size-6 shrink-0 text-primary" />
              <div className="flex flex-col gap-1">
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="leading-relaxed text-muted-foreground">{feature.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="apply"
        title="How to join"
        description="Manufacturer accounts are invite-only so that every product on Verifyam comes from a reviewed business."
        className="border-t border-border bg-card"
      >
        <ol className="flex flex-col gap-3 leading-relaxed">
          <li><span className="font-semibold">1. Tell us about your business.</span> <span className="text-muted-foreground">Send a manufacturer onboarding request with your company name, products and registration details.</span></li>
          <li><span className="font-semibold">2. We review and invite you.</span> <span className="text-muted-foreground">Once approved, you receive an invite link to create your organisation and console account.</span></li>
          <li><span className="font-semibold">3. Register products and print codes.</span> <span className="text-muted-foreground">Add your catalogue, invite your team, and start labelling.</span></li>
        </ol>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/contact?topic=manufacturer-onboarding#send-message"
            className="inline-flex min-h-12 items-center justify-center rounded-md bg-primary px-6 font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Start an onboarding request
          </Link>
          <a
            href={SUPPORT_PHONE_HREF}
            className="inline-flex min-h-12 items-center justify-center rounded-md border border-border bg-background px-6 font-medium text-foreground transition-colors hover:bg-secondary"
          >
            Call {SUPPORT_PHONE_DISPLAY}
          </a>
        </div>
        <p className="text-sm text-muted-foreground">
          Already have an invite link?{' '}
          <Link href="/admin/sign-up" className="font-medium text-foreground underline underline-offset-4">
            Create your console account
          </Link>
        </p>
      </Section>
    </PublicShell>
  )
}
