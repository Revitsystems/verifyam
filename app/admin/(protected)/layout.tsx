import Link from 'next/link'
import { and, eq } from 'drizzle-orm'
import { AdminNav, type AdminNavItem } from '@/components/admin-nav'
import { db } from '@/lib/db'
import { organizationMembers, organizations } from '@/lib/db/schema'
import { isPlatformOperator, requireOrganizationContext } from '@/lib/organizations'

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const context = await requireOrganizationContext()
  const { user, organization, membership } = context
  const [memberships, operator] = await Promise.all([
    db
      .select({ id: organizations.id, name: organizations.name })
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
      .where(and(eq(organizationMembers.userId, user.id), eq(organizationMembers.status, 'active'), eq(organizations.status, 'active')))
      .orderBy(organizations.name),
    isPlatformOperator(context),
  ])

  const navLinks: AdminNavItem[] = [
    { href: '/admin', label: 'Products' },
    ...(['owner', 'administrator'].includes(membership.role) ? [{ href: '/admin/team', label: 'Team' }] : []),
    { href: '/admin/nafdac', label: 'NAFDAC Registry' },
    ...(operator ? [{ href: '/admin/reports', label: 'Reports' }] : []),
  ]

  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/admin" className="min-w-0">
            <p className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
              Verifyam · Manufacturer
            </p>
            <p className="truncate text-sm font-semibold">{organization.name}</p>
          </Link>

          <AdminNav
            links={navLinks}
            roleLabel={membership.role.replaceAll('_', ' ')}
            userEmail={user.email}
            currentOrgId={organization.id}
            organizations={memberships}
          />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  )
}
