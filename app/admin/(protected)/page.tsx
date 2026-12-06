import Link from 'next/link'
import { desc, eq } from 'drizzle-orm'
import { AdminProductList } from '@/components/admin-product-list'
import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import { hasOrganizationPermission, requireOrganizationContext } from '@/lib/organizations'

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ access?: string; invite?: string }>
}) {
  const [{ access, invite }, context] = await Promise.all([searchParams, requireOrganizationContext()])
  const { organization } = context
  const rows = await db
    .select()
    .from(products)
    .where(eq(products.organizationId, organization.id))
    .orderBy(desc(products.createdAt))

  return (
    <div className="flex flex-col gap-8">
      {access === 'denied' && (
        <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-foreground">
          Your current role in {organization.name} does not permit that action.
        </p>
      )}
      {invite === 'invalid' && (
        <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-foreground">
          That organisation invitation could not be accepted. It may have expired, been revoked, or belong to another email.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-balance">Your products</h1>
          <p className="text-sm text-muted-foreground">
            Each registered item gets a unique code and QR label for consumers to verify.
          </p>
        </div>
        {hasOrganizationPermission(context.membership.role, 'manage_products') && (
          <Link
            href="/admin/products/new"
            className="rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
          >
            Register product
          </Link>
        )}
      </div>
      <AdminProductList products={rows} />
    </div>
  )
}
