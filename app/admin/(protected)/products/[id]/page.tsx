import Link from 'next/link'
import { notFound } from 'next/navigation'
import { and, desc, eq } from 'drizzle-orm'
import QRCode from 'qrcode'
import { ProductQrCard } from '@/components/product-qr-card'
import { ProductStatusForm } from '@/components/product-status-form'
import { PRODUCT_STATUS_LABELS, UUID_PATTERN, type ProductStatus } from '@/lib/admin/product-input'
import { db } from '@/lib/db'
import { products, verificationLogs } from '@/lib/db/schema'
import { lookupNafdacByNrn } from '@/lib/nafdac'
import { hasOrganizationPermission, requireOrganizationContext } from '@/lib/organizations'
import { decryptVerificationCode, formatVerificationCode } from '@/lib/verification-code'

const RESULT_LABELS: Record<string, string> = {
  authentic: 'Authentic',
  not_found: 'Not recognised',
  recalled: 'Recalled',
  flagged: 'Flagged',
  nafdac_registered: 'NAFDAC registered',
  nafdac_inactive: 'NAFDAC inactive',
  nafdac_not_registered: 'Not registered with NAFDAC',
}

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_PATTERN.test(id)) notFound()

  const context = await requireOrganizationContext()
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), eq(products.organizationId, context.organization.id)))
    .limit(1)
  if (!product) notFound()

  const canManageProducts = hasOrganizationPermission(context.membership.role, 'manage_products')
  const verificationCode = canManageProducts
    ? product.verificationCodeEncrypted && product.verificationCodeKeyVersion
      ? decryptVerificationCode(product.verificationCodeEncrypted, product.verificationCodeKeyVersion)
      : product.verificationCode
    : null
  if (canManageProducts && !verificationCode) {
    throw new Error('This product has no recoverable verification credential. Contact support before reprinting its label.')
  }

  let verificationUrl: URL | null = null
  if (verificationCode) {
    const configuredOrigin =
      process.env.NEXT_PUBLIC_APP_URL ??
      process.env.BETTER_AUTH_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined) ??
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ??
      process.env.V0_RUNTIME_URL
    if (!configuredOrigin) {
      throw new Error('Set NEXT_PUBLIC_APP_URL to the public Verifyam URL before generating QR labels.')
    }
    const origin = new URL(configuredOrigin).origin
    verificationUrl = new URL('/verify', origin)
    // Put the bearer code in the URL fragment so browsers do not send it in HTTP requests or Referer headers.
    verificationUrl.hash = new URLSearchParams({ code: verificationCode }).toString()
  }

  const [logs, qrDataUrl, nafdac] = await Promise.all([
    db
      .select()
      .from(verificationLogs)
      .where(eq(verificationLogs.productId, product.id))
      .orderBy(desc(verificationLogs.createdAt))
      .limit(20),
    verificationUrl ? QRCode.toDataURL(verificationUrl.toString(), { margin: 1, width: 240 }) : Promise.resolve(''),
    product.nafdacNumber ? lookupNafdacByNrn(product.nafdacNumber) : Promise.resolve(null),
  ])

  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin" className="text-sm text-primary underline-offset-4 hover:underline">
        Back to products
      </Link>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
        <section aria-labelledby="product-heading" className="flex flex-col gap-6">
          <header className="flex flex-col gap-1">
            <h1 id="product-heading" className="text-2xl font-semibold text-balance">
              {product.name}
            </h1>
            <p className="text-sm text-muted-foreground">{product.manufacturer}</p>
          </header>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">GTIN</dt>
              <dd className="font-mono">{product.gtin}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Serial number</dt>
              <dd className="font-mono">{product.serialNumber}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">SKU</dt>
              <dd>{product.sku}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Batch</dt>
              <dd>{product.batchNumber}</dd>
            </div>
            {canManageProducts && verificationCode && (
              <div>
                <dt className="text-muted-foreground">Verification code</dt>
                <dd className="font-mono">{formatVerificationCode(verificationCode)}</dd>
              </div>
            )}
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd>{PRODUCT_STATUS_LABELS[product.status as ProductStatus] ?? product.status}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">NAFDAC Reg. No.</dt>
              <dd className="font-mono">
                {product.nafdacNumber
                  ? `${product.nafdacNumber} (${nafdac ? (nafdac.registered ? 'Active in registry' : nafdac.status) : 'Not in registry'})`
                  : 'Not linked'}
              </dd>
            </div>
          </dl>

          {hasOrganizationPermission(context.membership.role, 'review_products') && (
            <ProductStatusForm productId={product.id} currentStatus={product.status} />
          )}

          <section aria-labelledby="logs-heading" className="flex flex-col gap-3">
            <h2 id="logs-heading" className="text-lg font-medium">
              Recent checks
            </h2>
            {logs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No consumer checks yet.</p>
            ) : (
              <ul className="divide-y divide-border rounded-md border border-border">
                {logs.map((log) => (
                  <li key={log.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                    <span>{RESULT_LABELS[log.result] ?? log.result}</span>
                    <time dateTime={log.createdAt.toISOString()} className="text-muted-foreground">
                      {log.createdAt.toLocaleString('en-GB')}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>

        {canManageProducts && verificationCode && verificationUrl && (
          <ProductQrCard
            productName={product.name}
            qrDataUrl={qrDataUrl}
            code={verificationCode}
            verificationUrl={verificationUrl.toString()}
          />
        )}
      </div>
    </div>
  )
}
