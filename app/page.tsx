import { Factory, Flag, QrCode, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { PublicShell, Section } from '@/components/public-page'
import { VerificationChecker } from '@/components/verification-checker'
import { SUPPORT_PHONE_DISPLAY, SUPPORT_PHONE_HREF, SUPPORT_WHATSAPP_HREF } from '@/lib/site'

const STEPS = [
  {
    icon: QrCode,
    title: 'Find the code',
    body: 'Look for the Verifyam QR code on the label, or the NAFDAC Registration Number (NRN) on the pack.',
  },
  {
    icon: ShieldCheck,
    title: 'Check it here',
    body: 'Scan the QR or type the code. We check manufacturer records and Verifyam’s NAFDAC registry snapshot.',
  },
  {
    icon: Flag,
    title: 'Act on the result',
    body: 'Each result tells you what to do next, including how to report a product that looks wrong.',
  },
]

export default function HomePage() {
  return (
    <PublicShell>
      <section aria-labelledby="hero-heading" className="border-b border-border bg-card">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 md:py-16 lg:grid-cols-[1fr_28rem] lg:items-start">
          <div className="flex flex-col gap-5 lg:pt-4">
            <p className="text-sm font-medium text-primary">Product verification for everyday buyers</p>
            <h1 id="hero-heading" className="text-3xl font-semibold tracking-tight text-balance md:text-5xl">
              Check a product before you rely on it
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
              Scan the QR code on the label, or type the verification code or NAFDAC number printed on the pack.
            </p>
            <ul className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
              <li>No account needed. Checks are free.</li>
              <li>
                Need help?{' '}
                <a href={SUPPORT_PHONE_HREF} className="font-medium text-foreground underline underline-offset-4">
                  Call {SUPPORT_PHONE_DISPLAY}
                </a>{' '}
                or{' '}
                <a
                  href={SUPPORT_WHATSAPP_HREF}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  message us on WhatsApp
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                .
              </li>
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-background p-5 shadow-sm">
            <VerificationChecker />
          </div>
        </div>
      </section>

      <Section id="how" title="How a check works">
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.title} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
              <step.icon aria-hidden="true" className="size-6 text-primary" />
              <h3 className="font-semibold">{step.title}</h3>
              <p className="leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
        <Link href="/how-it-works" className="self-start font-medium text-primary underline underline-offset-4">
          Learn what each result means
        </Link>
      </Section>

      <Section className="border-t border-border bg-card" id="limits" title="What a check can and cannot tell you">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-5">
            <h3 className="font-semibold">A check tells you</h3>
            <p className="leading-relaxed text-muted-foreground">
              Whether the code matches a product record created by a manufacturer on Verifyam, whether
              that product has been recalled or flagged, whether the code has been checked unusually often,
              and how a linked NAFDAC Registration Number appears in Verifyam&apos;s registry snapshot.
            </p>
          </div>
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-5">
            <h3 className="font-semibold">A check does not tell you</h3>
            <p className="leading-relaxed text-muted-foreground">
              Official real-time regulatory approval (always cross-check directly with NAFDAC when unsure),
              whether the product has been stored correctly, or whether the packaging was tampered with.
              Always inspect the product too.
            </p>
          </div>
        </div>
      </Section>

      <Section id="next">
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            href="/report-a-product"
            className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary"
          >
            <Flag aria-hidden="true" className="size-6 text-destructive" />
            <h2 className="text-lg font-semibold">Found something suspicious?</h2>
            <p className="leading-relaxed text-muted-foreground">
              Report a product with an unrecognised code, odd packaging, or one that seems wrong.
            </p>
            <span className="font-medium text-primary group-hover:underline">Report a product</span>
          </Link>
          <Link
            href="/manufacturers"
            className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary"
          >
            <Factory aria-hidden="true" className="size-6 text-primary" />
            <h2 className="text-lg font-semibold">Are you a manufacturer?</h2>
            <p className="leading-relaxed text-muted-foreground">
              Register your products, print verification codes, and manage team access for your organisation.
            </p>
            <span className="font-medium text-primary group-hover:underline">Verifyam for manufacturers</span>
          </Link>
        </div>
      </Section>
    </PublicShell>
  )
}
