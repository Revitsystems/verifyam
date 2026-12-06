import { OctagonAlert, SearchX, ShieldCheck, TriangleAlert, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type {
  NafdacSummary,
  PublicProduct,
  VerificationOutcome,
  VerificationResult,
} from '@/lib/verification-shared'

type ResultCopy = {
  title: string
  description: string
  nextStep: string
  icon: LucideIcon
  iconClass: string
  borderClass: string
  reportLabel: string
}

const RESULT_COPY: Record<VerificationResult, ResultCopy> = {
  authentic: {
    title: 'Code matches an active record',
    description:
      'This code matches a product registered with Verifyam that has not been recalled or flagged.',
    nextStep:
      'Also check that the packaging is sealed and undamaged, and that the details below match the product in your hand.',
    icon: ShieldCheck,
    iconClass: 'text-success',
    borderClass: 'border-success/40',
    reportLabel: 'Something looks wrong? Report it',
  },
  recalled: {
    title: 'This product has been recalled',
    description: 'The manufacturer has recalled this product.',
    nextStep: 'Stop using it. Keep the packaging and contact the manufacturer or seller for next steps.',
    icon: OctagonAlert,
    iconClass: 'text-destructive',
    borderClass: 'border-destructive/50',
    reportLabel: 'Report this product',
  },
  flagged: {
    title: 'Needs review',
    description: 'This code has been flagged and could not be confirmed.',
    nextStep: 'Do not rely on this product until you have checked with the seller or manufacturer.',
    icon: TriangleAlert,
    iconClass: 'text-warning',
    borderClass: 'border-warning/60',
    reportLabel: 'Report this product',
  },
  not_found: {
    title: 'Code not recognised',
    description: 'We could not match this code to any product or NAFDAC registration number on Verifyam.',
    nextStep:
      'Check the code on the label and try again. If it still is not recognised, the product may not be genuine. Do not use it until you are sure.',
    icon: SearchX,
    iconClass: 'text-muted-foreground',
    borderClass: 'border-border',
    reportLabel: 'Report a suspicious product',
  },
  nafdac_registered: {
    title: 'Registered in NAFDAC Greenbook',
    description:
      'This NAFDAC Registration Number matches an active entry in Verifyam’s local NAFDAC registry.',
    nextStep:
      'Confirm the product name and manufacturer below match the packaging, and inspect the seal before use.',
    icon: ShieldCheck,
    iconClass: 'text-success',
    borderClass: 'border-success/40',
    reportLabel: 'Something looks wrong? Report it',
  },
  nafdac_inactive: {
    title: 'NAFDAC registration inactive',
    description:
      'This NAFDAC Registration Number appears in the registry, but its approval is no longer active.',
    nextStep:
      'Do not rely on this product without confirming directly with NAFDAC (greenbook.nafdac.gov.ng).',
    icon: OctagonAlert,
    iconClass: 'text-destructive',
    borderClass: 'border-destructive/50',
    reportLabel: 'Report this product',
  },
  nafdac_not_registered: {
    title: 'Not found in NAFDAC registry',
    description:
      'This looks like a NAFDAC Registration Number, but it was not found in Verifyam’s local NAFDAC registry.',
    nextStep:
      'Verify the number printed on the pack and cross-check directly on greenbook.nafdac.gov.ng before relying on it.',
    icon: TriangleAlert,
    iconClass: 'text-warning',
    borderClass: 'border-warning/60',
    reportLabel: 'Report a suspicious product',
  },
}

type VerificationResultPanelProps = {
  outcome: VerificationOutcome
}

export function VerificationResultPanel({ outcome }: VerificationResultPanelProps) {
  const copy = RESULT_COPY[outcome.result]
  const Icon = copy.icon
  const displayCode = outcome.code || outcome.checkedCode || ''
  const repeated = outcome.repeatScanCount !== null
  const description = repeated
    ? `This code has been checked ${outcome.repeatScanCount} times. Repeated checks can happen for legitimate reasons, but this activity is unusual and needs further review.`
    : copy.description
  const nextStep = repeated
    ? 'Check the packaging and purchase source, and contact the manufacturer or Verifyam support if anything seems wrong. Scan frequency alone does not prove that a product is counterfeit.'
    : copy.nextStep
  // Pass the code in the URL fragment rather than a query parameter to avoid server-log exposure.
  const reportHref = displayCode
    ? `/report-a-product#code=${encodeURIComponent(displayCode)}`
    : '/report-a-product'

  return (
    <article
      aria-live="polite"
      className={`flex flex-col gap-4 rounded-xl border bg-card p-5 ${copy.borderClass}`}
    >
      <header className="flex items-start gap-3">
        <Icon aria-hidden="true" className={`mt-0.5 size-7 shrink-0 ${copy.iconClass}`} />
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight text-balance">{copy.title}</h2>
          {displayCode && <p className="font-mono text-sm text-muted-foreground">{displayCode}</p>}
        </div>
      </header>
      <div className="flex flex-col gap-2">
        <p className="text-pretty leading-relaxed text-foreground">{description}</p>
        <p className="text-pretty leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">What to do next: </span>
          {nextStep}
        </p>
      </div>
      {outcome.product && <ProductDetails product={outcome.product} nafdac={outcome.nafdac} />}
      {!outcome.product && outcome.nafdac && <NafdacDetails nafdac={outcome.nafdac} />}
      <div className="flex flex-col gap-3 border-t pt-4">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {outcome.nafdac
            ? 'NAFDAC data comes from Verifyam’s local registry snapshot; always verify directly with NAFDAC when unsure.'
            : 'Regulatory approval is not guaranteed by a code match alone.'}{' '}
          <Link href="/verification-disclaimer" className="font-medium text-foreground underline underline-offset-4">
            What a result means
          </Link>
        </p>
        <Link
          href={reportHref}
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
        >
          {copy.reportLabel}
        </Link>
      </div>
    </article>
  )
}

function ProductDetails({
  product,
  nafdac,
}: {
  product: PublicProduct
  nafdac: NafdacSummary | null
}) {
  const nafdacStatusText = nafdac
    ? `${nafdac.nrn} — ${nafdac.registered ? 'Registered with NAFDAC (Active)' : `NAFDAC ${nafdac.status}`}`
    : product.nafdacNumber
      ? `${product.nafdacNumber} — Not found in local NAFDAC registry`
      : null

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 text-sm">
      <DetailItem label="Product" value={product.name} wide />
      <DetailItem label="Manufacturer" value={product.manufacturer} />
      <DetailItem label="SKU" value={product.sku} mono />
      <DetailItem label="Batch" value={product.batchNumber} mono />
      {nafdacStatusText && <DetailItem label="NAFDAC status" value={nafdacStatusText} wide />}
      {product.description && <DetailItem label="About" value={product.description} wide />}
    </dl>
  )
}

function NafdacDetails({ nafdac }: { nafdac: NafdacSummary }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 text-sm">
      <DetailItem label="Product" value={nafdac.productName} wide />
      <DetailItem label="NAFDAC Reg. No." value={nafdac.nrn} mono />
      <DetailItem label="Status" value={nafdac.status.toUpperCase()} />
      <DetailItem label="Category" value={nafdac.category} />
      {nafdac.subcategory && <DetailItem label="Subcategory" value={nafdac.subcategory} />}
      <DetailItem label="Manufacturer" value={nafdac.manufacturer} wide />
      {nafdac.presentation && <DetailItem label="Presentation" value={nafdac.presentation} wide />}
      {nafdac.packSize && <DetailItem label="Pack size" value={nafdac.packSize} />}
      {nafdac.country && <DetailItem label="Country" value={nafdac.country} />}
      {nafdac.expiryDate && <DetailItem label="Expiry date" value={nafdac.expiryDate} mono />}
      {nafdac.activeIngredients && (
        <DetailItem label="Active ingredients" value={nafdac.activeIngredients} wide />
      )}
      {nafdac.applicant && <DetailItem label="Applicant" value={nafdac.applicant} wide />}
    </dl>
  )
}

type DetailItemProps = {
  label: string
  value: string
  mono?: boolean
  wide?: boolean
}

function DetailItem({ label, value, mono = false, wide = false }: DetailItemProps) {
  return (
    <div className={wide ? 'col-span-2' : undefined}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={mono ? 'font-mono break-all' : 'font-medium'}>{value}</dd>
    </div>
  )
}
