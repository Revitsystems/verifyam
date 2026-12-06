import { randomUUID } from 'node:crypto'
import { and, asc, count, desc, eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { organizationMembers, organizations } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'

export const ORGANIZATION_ROLES = ['owner', 'administrator', 'product_manager', 'compliance_reviewer', 'read_only'] as const
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number]

export type OrganizationContext = {
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>
  organization: typeof organizations.$inferSelect
  membership: typeof organizationMembers.$inferSelect
}

export async function createOrganizationForUser(userId: string, name: string) {
  const safeName = name.trim().slice(0, 120) || 'My Organisation'
  const baseSlug = safeName.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'organisation'
  const slug = `${baseSlug}-${randomUUID().slice(0, 8)}`
  return db.transaction(async (tx) => {
    const [organization] = await tx.insert(organizations).values({ name: safeName, slug, createdBy: userId }).returning()
    await tx.insert(organizationMembers).values({
      organizationId: organization.id,
      userId,
      role: 'owner',
      isPrimary: true,
      status: 'active',
    })
    return organization
  })
}

export async function getOrganizationContext(): Promise<OrganizationContext | null> {
  const user = await getCurrentUser()
  if (!user) return null
  const rows = await db
    .select({ organization: organizations, membership: organizationMembers })
    .from(organizationMembers)
    .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
    .where(and(eq(organizationMembers.userId, user.id), eq(organizationMembers.status, 'active'), eq(organizations.status, 'active')))
    .orderBy(desc(organizationMembers.isPrimary), asc(organizationMembers.joinedAt))
    .limit(1)
  const row = rows[0]
  return row ? { user, organization: row.organization, membership: row.membership } : null
}

export async function requireOrganizationContext(): Promise<OrganizationContext> {
  const context = await getOrganizationContext()
  if (!context) {
    const user = await getCurrentUser()
    if (!user) redirect('/admin/sign-in')
    redirect('/account')
  }
  return context
}

export function hasOrganizationPermission(role: string, permission: 'manage_members' | 'manage_products' | 'review_products' | 'view_products') {
  const grants: Record<string, string[]> = {
    owner: ['manage_members', 'manage_products', 'review_products', 'view_products'],
    administrator: ['manage_members', 'manage_products', 'review_products', 'view_products'],
    product_manager: ['manage_products', 'view_products'],
    compliance_reviewer: ['review_products', 'view_products'],
    read_only: ['view_products'],
  }
  return grants[role]?.includes(permission) ?? false
}

export async function requireOrganizationPermission(permission: Parameters<typeof hasOrganizationPermission>[1]) {
  const context = await requireOrganizationContext()
  if (!hasOrganizationPermission(context.membership.role, permission)) redirect('/admin?access=denied')
  return context
}

function configuredPlatformAdminEmails(): string[] {
  return (process.env.PLATFORM_ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

/**
 * Platform operators manage cross-tenant surfaces (global NAFDAC registry,
 * onboarding new separate organisations, and reviewing global safety reports).
 * When PLATFORM_ADMIN_EMAILS is configured, only listed emails qualify; otherwise
 * a single-organisation bootstrap owner is permitted until a second active org exists.
 */
export async function isPlatformOperator(context: OrganizationContext): Promise<boolean> {
  const configured = configuredPlatformAdminEmails()
  if (configured.length > 0) {
    return configured.includes(context.user.email.toLowerCase())
  }
  if (context.membership.role !== 'owner') return false
  const [row] = await db
    .select({ total: count() })
    .from(organizations)
    .where(eq(organizations.status, 'active'))
  return (row?.total ?? 0) <= 1
}

export async function requirePlatformOperator(): Promise<OrganizationContext> {
  const context = await requireOrganizationContext()
  if (!(await isPlatformOperator(context))) {
    redirect('/admin?access=denied')
  }
  return context
}
