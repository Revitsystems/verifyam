import { OctagonAlert, SearchX, ShieldCheck, TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageIntro, PublicShell, Section } from '@/components/public-page'

export const metadata: Metadata = {
  title: 'How it works',
  description: 'How Verifyam product checks work, and what each result means.',
}

const RESULTS = [
  {
    icon: ShieldCheck,
    tone: 'text-success',
    title: 'Code matches an active record',
    meaning: 'The code was created by a manufacturer on Verifyam and the product has not been recalled or flagged.',
    action: 'Also check the seal and packaging, and that the product details match what you are holding.',
  },
  {
    icon: ShieldCheck,
    tone: 'text-success',
    title: 'Registered in NAFDAC Greenbook',
    meaning: 'The NAFDAC Registration Number (NRN) matches an active entry in Verifyam’s local NAFDAC registry snapshot.',
    action: 'Check that the product name, active ingredients, and manufacturer match the physical packaging.',
  },
  {
    icon: SearchX,
    tone: 'text-muted-foreground',
    title: 'Code not recognised',
    meaning: 'No registered product or NAFDAC entry uses this code. It may have been mistyped, or the product may not be genuine.',
    action: 'Re-enter the code carefully. If it still fails, do not use the product and report it.',
  },
  {
    icon: TriangleAlert,
    tone: 'text-warning',
    title: 'Needs review',
    meaning:
      'The product has been flagged, or its code has been checked many more times than a genuine item would be. Copied codes behave like this.',
    action: 'Ask the seller or manufacturer before relying on it, and report it if you are unsure.',
  },
  {
    icon: OctagonAlert,
    tone: 'text-destructive',
    title: 'This product has been recalled / NAFDAC inactive',
    meaning: 'The manufacturer has withdrawn this product or batch, or the NAFDAC registration is expired, suspended, or revoked.',
    action: 'Stop using it. Keep the packaging and contact the manufacturer, seller, or NAFDAC.',
  },
]

export default function HowItWorksPage() {
  return (
    <PublicShell>
      <PageIntro
        eyebrow="How it works"
        title="How Verifyam checks a product"
        description="Manufacturers register each product or batch with us and print a unique code on the label. When you check that code or a NAFDAC Registration Number, we compare it with registered records."
      />

      <Section id="flow" title="The journey of a code">
        <ol className="flex flex-col gap-4">
          {[
            ['A manufacturer registers a product', 'They add the product, SKU, batch, and optional NAFDAC number to Verifyam, and we create a unique protected code for it.'],
            ['The code goes on the label', 'It is printed as a QR code with the text code beneath it.'],
            ['You check the code', 'Scan or type it on Verifyam. No app or account is needed.'],
            ['We show the record and its status', 'You see the product details, any linked NAFDAC status, and whether it is active, flagged or recalled.'],
          ].map(([title, body], index) => (
            <li key={title} className="flex gap-4 rounded-xl border border-border bg-card p-5">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-sm font-semibold text-accent-foreground"
              >
                {index + 1}
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-semibold">{title}</h3>
                <p className="leading-relaxed text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        id="results"
        title="What each result means"
        description="Results are written to tell you what to do next, not just a status."
        className="border-t border-border bg-card"
      >
        <ul className="grid gap-4 md:grid-cols-2">
          {RESULTS.map((result) => (
            <li key={result.title} className="flex flex-col gap-3 rounded-xl border border-border bg-background p-5">
              <div className="flex items-center gap-3">
                <result.icon aria-hidden="true" className={`size-6 shrink-0 ${result.tone}`} />
                <h3 className="font-semibold">{result.title}</h3>
              </div>
              <p className="leading-relaxed text-muted-foreground">{result.meaning}</p>
              <p className="leading-relaxed">
                <span className="font-medium">What to do: </span>
                {result.action}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="limits" title="Limits of a check">
        <p className="max-w-3xl leading-relaxed text-muted-foreground">
          A matching code is strong evidence, but not proof. Codes can be photographed and copied, and a
          check cannot see how a product was stored. Verifyam&apos;s NAFDAC lookup uses a local registry
          snapshot and does not replace official confirmation directly from NAFDAC.{' '}
          <Link href="/verification-disclaimer" className="font-medium text-primary underline underline-offset-4">
            Read the full verification limitations
          </Link>
          .
        </p>
      </Section>
    </PublicShell>
  )
}
