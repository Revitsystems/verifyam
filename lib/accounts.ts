'use server'

import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, isNull } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { anyManufacturerExists, auth, MANUFACTURER_ROLE } from '@/lib/auth'
import { db, pool } from '@/lib/db'
import { manufacturerInvites } from '@/lib/db/schema'
import { createOrganizationForUser, requirePlatformOperator } from '@/lib/organizations'
import { clientIdentifier, consumeRateLimit } from '@/lib/rate-limit'

const INVITE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000
const SIGN_UP_RATE_LIMIT = { scope: 'account-sign-up', limit: 10, windowSeconds: 60 * 60 }
const GENERIC_SIGN_UP_ERROR = 'We could not create the account. Check the details and try again.'

export type AccountFormValues = { name: string; email: string }
export type AccountFormState = { error: string | null; values: AccountFormValues }
export type InviteFormState = { token: string | null; error: string | null }

const accountSchema = z.object({
  accountType: z.enum(['consumer', 'manufacturer']),
  name: z.string().trim().min(1, 'Enter your name.').max(100, 'Keep your name under 100 characters.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
  password: z
    .string()
    .min(10, 'Use at least 10 characters.')
    .max(128, 'Use 128 characters or fewer.'),
  inviteToken: z.string().max(64).default(''),
  returnTo: z
    .string()
    .max(500)
    .default('/account')
    .refine((value) => value.startsWith('/') && !value.startsWith('//') && !value.includes('\\'), 'Invalid return path.'),
})

function readText(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

function hashInviteToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

async function createEmailAccount(input: {
  name: string
  email: string
  password: string
}): Promise<string | null> {
  try {
    const result = await auth.api.signUpEmail({ body: input })
    return result.user.id
  } catch (error) {
    console.error('Account creation failed', error)
    return null
  }
}

// Claims an invite in one conditional UPDATE so two requests cannot both use it.
async function claimInvite(token: string): Promise<string | null> {
  const [claimed] = await db
    .update(manufacturerInvites)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(manufacturerInvites.tokenHash, hashInviteToken(token)),
        isNull(manufacturerInvites.usedAt),
        gt(manufacturerInvites.expiresAt, new Date()),
      ),
    )
    .returning({ id: manufacturerInvites.id })
  return claimed?.id ?? null
}

async function releaseInvite(inviteId: string): Promise<void> {
  await db
    .update(manufacturerInvites)
    .set({ usedAt: null })
    .where(eq(manufacturerInvites.id, inviteId))
}

export async function createAccount(
  _previousState: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const values: AccountFormValues = {
    name: readText(formData, 'name').slice(0, 100),
    email: readText(formData, 'email').slice(0, 254),
  }

  const rateLimit = await consumeRateLimit(
    SIGN_UP_RATE_LIMIT.scope,
    clientIdentifier(await headers()),
    SIGN_UP_RATE_LIMIT.limit,
    SIGN_UP_RATE_LIMIT.windowSeconds,
  )
  if (!rateLimit.allowed) {
    return { error: 'Too many sign-up attempts. Please wait and try again.', values }
  }

  const parsed = accountSchema.safeParse({
    accountType: readText(formData, 'accountType'),
    name: readText(formData, 'name'),
    email: readText(formData, 'email'),
    password: readText(formData, 'password'),
    inviteToken: readText(formData, 'inviteToken'),
    returnTo: readText(formData, 'returnTo') || '/account',
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? GENERIC_SIGN_UP_ERROR, values }
  }
  const { accountType, name, email, password, inviteToken, returnTo } = parsed.data

  if (accountType === 'consumer') {
    const userId = await createEmailAccount({ name, email, password })
    if (!userId) return { error: GENERIC_SIGN_UP_ERROR, values }
    redirect(returnTo)
  }

  let inviteId: string | null = null
  if (inviteToken) {
    inviteId = await claimInvite(inviteToken)
    if (!inviteId) {
      return { error: 'This invite link is invalid, expired, or already used.', values }
    }
  } else if (await anyManufacturerExists()) {
    return {
      error: 'Manufacturer accounts need an invite link from an existing manufacturer.',
      values,
    }
  }

  const userId = await createEmailAccount({ name, email, password })
  if (!userId) {
    if (inviteId) await releaseInvite(inviteId)
    return { error: GENERIC_SIGN_UP_ERROR, values }
  }

  await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [MANUFACTURER_ROLE, userId])
  await createOrganizationForUser(userId, name)
  redirect('/admin')
}

export async function createManufacturerInvite(
  _previousState: InviteFormState,
  _formData: FormData,
): Promise<InviteFormState> {
  const { user } = await requirePlatformOperator()
  const token = randomBytes(32).toString('base64url')

  await db.insert(manufacturerInvites).values({
    tokenHash: hashInviteToken(token),
    createdBy: user.id,
    expiresAt: new Date(Date.now() + INVITE_LIFETIME_MS),
  })

  return { token, error: null }
}
