'use server'

import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, isNull, ne, sql } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db, pool } from '@/lib/db'
import { organizationInvites, organizationMembers, organizations, platformOperators } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import {
  isRootPlatformAdmin,
  ORGANIZATION_ROLES,
  requireOrganizationPermission,
  requirePlatformOperator,
  type OrganizationRole,
} from '@/lib/organizations'

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  role: z.enum(['administrator', 'product_manager', 'compliance_reviewer', 'read_only']),
})

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export type OrganizationInviteState = { token: string | null; error: string | null }

export async function createOrganizationInvite(
  _previousState: OrganizationInviteState,
  formData: FormData,
): Promise<OrganizationInviteState> {
  const context = await requireOrganizationPermission('manage_members')
  const parsed = inviteSchema.safeParse({ email: formData.get('email'), role: formData.get('role') })
  if (!parsed.success) return { token: null, error: 'Enter a valid email and choose a permitted role.' }
  const { email, role } = parsed.data
  if (email === context.user.email.toLowerCase()) return { token: null, error: 'You cannot invite yourself.' }
  const { rows: existingMember } = await pool.query(
    `SELECT m.id FROM organization_members m JOIN "user" u ON u.id = m.user_id
      WHERE m.organization_id = $1 AND lower(u.email) = $2 AND m.status = 'active' LIMIT 1`,
    [context.organization.id, email],
  )
  if (existingMember.length) return { token: null, error: 'This person is already a member of the organisation.' }

  const token = randomBytes(32).toString('base64url')
  await db.update(organizationInvites)
    .set({ revokedAt: new Date() })
    .where(and(
      eq(organizationInvites.organizationId, context.organization.id),
      eq(organizationInvites.email, email),
      isNull(organizationInvites.acceptedAt),
      isNull(organizationInvites.revokedAt),
    ))
  await db.insert(organizationInvites).values({
    organizationId: context.organization.id,
    email,
    role,
    tokenHash: hashToken(token),
    createdBy: context.user.id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  })
  revalidatePath('/admin/team')
  return { token, error: null }
}

export async function acceptOrganizationInvite(formData: FormData): Promise<void> {
  const user = await getCurrentUser()
  if (!user) redirect('/admin/sign-in')
  const token = String(formData.get('token') ?? '').trim()
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(token)) redirect('/admin?invite=invalid')

  const outcome = await db.transaction(async (tx) => {
    // Lock the invitation before changing anything so duplicate/already-member
    // checks run before marking accepted_at.
    const [inviteRow] = await tx
      .select({ invite: organizationInvites })
      .from(organizationInvites)
      .innerJoin(organizations, eq(organizationInvites.organizationId, organizations.id))
      .where(and(
        eq(organizationInvites.tokenHash, hashToken(token)),
        eq(organizationInvites.email, user.email.toLowerCase()),
        isNull(organizationInvites.acceptedAt),
        isNull(organizationInvites.revokedAt),
        gt(organizationInvites.expiresAt, new Date()),
        eq(organizations.status, 'active'),
      ))
      .for('update')
      .limit(1)
    const invite = inviteRow?.invite
    if (!invite || !['administrator', 'product_manager', 'compliance_reviewer', 'read_only'].includes(invite.role)) return false

    const [existing] = await tx.select()
      .from(organizationMembers)
      .where(and(eq(organizationMembers.organizationId, invite.organizationId), eq(organizationMembers.userId, user.id)))
      .for('update')
      .limit(1)
    if (existing?.status === 'active') return false

    await tx.update(organizationMembers)
      .set({ isPrimary: false })
      .where(eq(organizationMembers.userId, user.id))

    if (existing) {
      await tx.update(organizationMembers)
        .set({ role: invite.role, status: 'active', invitedBy: invite.createdBy, joinedAt: new Date(), isPrimary: true })
        .where(eq(organizationMembers.id, existing.id))
    } else {
      await tx.insert(organizationMembers).values({
        organizationId: invite.organizationId,
        userId: user.id,
        role: invite.role,
        status: 'active',
        invitedBy: invite.createdBy,
        isPrimary: true,
      })
    }

    const [accepted] = await tx.update(organizationInvites)
      .set({ acceptedAt: new Date() })
      .where(and(eq(organizationInvites.id, invite.id), isNull(organizationInvites.acceptedAt), isNull(organizationInvites.revokedAt)))
      .returning({ id: organizationInvites.id })
    if (!accepted) throw new Error('Invitation was consumed concurrently.')

    await tx.execute(sql`UPDATE "user" SET role = 'manufacturer' WHERE id = ${user.id}`)
    return true
  })

  if (!outcome) redirect('/admin?invite=invalid')
  redirect('/admin')
}

export async function updateOrganizationMember(formData: FormData): Promise<void> {
  const context = await requireOrganizationPermission('manage_members')
  const memberId = String(formData.get('memberId') ?? '')
  const role = String(formData.get('role') ?? '') as OrganizationRole
  if (!/^[0-9a-f-]{36}$/i.test(memberId) || !ORGANIZATION_ROLES.includes(role) || role === 'owner') return

  await db.update(organizationMembers)
    .set({ role })
    .where(and(
      eq(organizationMembers.id, memberId),
      eq(organizationMembers.organizationId, context.organization.id),
      eq(organizationMembers.status, 'active'),
      ne(organizationMembers.role, 'owner'),
    ))
  revalidatePath('/admin/team')
}

export async function removeOrganizationMember(formData: FormData): Promise<void> {
  const context = await requireOrganizationPermission('manage_members')
  const memberId = String(formData.get('memberId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(memberId)) return
  await db.transaction(async (tx) => {
    const [removed] = await tx.update(organizationMembers)
      .set({ status: 'removed' })
      .where(and(
        eq(organizationMembers.id, memberId),
        eq(organizationMembers.organizationId, context.organization.id),
        eq(organizationMembers.status, 'active'),
        ne(organizationMembers.role, 'owner'),
        ne(organizationMembers.userId, context.user.id),
      ))
      .returning({ userId: organizationMembers.userId })

    if (!removed) return
    await tx.execute(sql`UPDATE "user" SET role = CASE WHEN EXISTS (
      SELECT 1 FROM organization_members
      WHERE user_id = ${removed.userId} AND status = 'active'
    ) THEN 'manufacturer' ELSE 'consumer' END WHERE id = ${removed.userId}`)
  })
  revalidatePath('/admin/team')
}

export async function revokeOrganizationInvite(formData: FormData): Promise<void> {
  const context = await requireOrganizationPermission('manage_members')
  const inviteId = String(formData.get('inviteId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(inviteId)) return
  await db.update(organizationInvites)
    .set({ revokedAt: new Date() })
    .where(and(
      eq(organizationInvites.id, inviteId),
      eq(organizationInvites.organizationId, context.organization.id),
      isNull(organizationInvites.acceptedAt),
      isNull(organizationInvites.revokedAt),
    ))
  revalidatePath('/admin/team')
}

export async function switchOrganization(formData: FormData): Promise<void> {
  const context = await requireOrganizationPermission('view_products')
  const organizationId = String(formData.get('organizationId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(organizationId)) return
  await db.transaction(async (tx) => {
    const [target] = await tx.select({ id: organizationMembers.id })
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
      .where(and(
        eq(organizationMembers.organizationId, organizationId),
        eq(organizationMembers.userId, context.user.id),
        eq(organizationMembers.status, 'active'),
        eq(organizations.status, 'active'),
      ))
      .limit(1)
    if (!target) return
    await tx.update(organizationMembers)
      .set({ isPrimary: false })
      .where(eq(organizationMembers.userId, context.user.id))
    await tx.update(organizationMembers)
      .set({ isPrimary: true })
      .where(eq(organizationMembers.id, target.id))
  })
  redirect('/admin')
}

export type PlatformOperatorState = { error: string | null; success: string | null }

const operatorEmailSchema = z.string().trim().toLowerCase().email().max(254)

export async function grantPlatformOperator(
  _previousState: PlatformOperatorState,
  formData: FormData,
): Promise<PlatformOperatorState> {
  const context = await requirePlatformOperator()
  const parsed = operatorEmailSchema.safeParse(formData.get('email'))
  if (!parsed.success) return { error: 'Enter a valid email address.', success: null }

  const email = parsed.data
  if (isRootPlatformAdmin(email)) {
    return {
      error: null,
      success: `${email} is already a permanent root operator via PLATFORM_ADMIN_EMAILS.`,
    }
  }

  await db
    .insert(platformOperators)
    .values({
      email,
      grantedBy: context.user.email.trim().toLowerCase(),
    })
    .onConflictDoNothing()

  revalidatePath('/admin/team')
  revalidatePath('/admin/nafdac')
  revalidatePath('/admin/reports')
  revalidatePath('/admin')

  return {
    error: null,
    success: `Platform operator access granted to ${email}.`,
  }
}

export async function revokePlatformOperator(formData: FormData): Promise<void> {
  const context = await requirePlatformOperator()
  const operatorId = String(formData.get('operatorId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(operatorId)) return

  const currentEmail = context.user.email.trim().toLowerCase()
  await db
    .delete(platformOperators)
    .where(
      and(
        eq(platformOperators.id, operatorId),
        ne(sql`lower(${platformOperators.email})`, currentEmail),
      ),
    )

  revalidatePath('/admin/team')
  revalidatePath('/admin/nafdac')
  revalidatePath('/admin/reports')
  revalidatePath('/admin')
}
