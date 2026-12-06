import Link from 'next/link'
import { redirect } from 'next/navigation'
import { desc, eq } from 'drizzle-orm'
import { SignOutButton } from '@/components/sign-out-button'
import { SiteHeader } from '@/components/site-header'
import { MANUFACTURER_ROLE } from '@/lib/auth'
import { db } from '@/lib/db'
import { products, verificationLogs } from '@/lib/db/schema'
import { getOrganizationContext } from '@/lib/organizations'
import { getCurrentUser } from '@/lib/session'

const RESULT_LABELS: Record<string, string> = {
  authentic: 'Genuine',
  recalled: 'Recalled',
  flagged: 'Flagged for review',
  not_found: 'Not found',
  nafdac_registered: 'NAFDAC registered',
  nafdac_inactive: 'NAFDAC registration inactive',
  nafdac_not_registered: 'Not registered with NAFDAC',
}

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export default async function AccountPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in')
  if (user.role === MANUFACTURER_ROLE) {
    const organization = await getOrganizationContext()
    if (organization) redirect('/admin')
    return (
      <div className="min-h-dvh bg-background text-foreground">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 py-10">
          <h1 className="text-2xl font-semibold">Organisation access unavailable</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your account does not currently have an active manufacturer organisation. Contact Verifyam support so the account can be reviewed. Your account and product records have not been deleted.
          </p>
          <SignOutButton redirectTo="/" />
        </main>
      </div>
    )
  }

  const checks = await db
    .select({
      id: verificationLogs.id,
      result: verificationLogs.result,
      createdAt: verificationLogs.createdAt,
      productName: products.name,
    })
    .from(verificationLogs)
    .leftJoin(products, eq(verificationLogs.productId, products.id))
    .where(eq(verificationLogs.userId, user.id))
    .orderBy(desc(verificationLogs.createdAt))
    .limit(50)

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-5 py-10">
        <header className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-balance">My checks</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Products you verified while signed in, newest first.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Check a product
            </Link>
            <SignOutButton redirectTo="/" />
          </div>
        </header>

        {checks.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No checks yet. Verify a product and it will appear here.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {checks.map((check) => (
              <li key={check.id} className="flex flex-col gap-1 px-4 py-3">
                <span className="font-medium">{check.productName ?? 'Unknown product'}</span>
                <span className="text-sm text-muted-foreground">
                  {RESULT_LABELS[check.result] ?? 'Checked'} ·{' '}
                  <time dateTime={check.createdAt.toISOString()}>
                    {DATE_FORMAT.format(check.createdAt)}
                  </time>
                </span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
