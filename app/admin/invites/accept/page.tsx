import { createHash } from 'node:crypto'
import Link from 'next/link'
import { and, eq, gt, isNull } from 'drizzle-orm'
import { SignOutButton } from '@/components/sign-out-button'
import { db } from '@/lib/db'
import { organizationInvites, organizations } from '@/lib/db/schema'
import { acceptOrganizationInvite } from '@/lib/organization-actions'
import { getCurrentUser } from '@/lib/session'

type Props = { searchParams: Promise<{ token?: string | string[] }> }

export default async function AcceptOrganizationInvitePage({ searchParams }: Props) {
  const { token } = await searchParams
  const inviteToken = typeof token === 'string' ? token : ''
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(inviteToken)) {
    return <InvalidInvitation />
  }

  const tokenHash = createHash('sha256').update(inviteToken).digest('hex')
  const [invite] = await db
    .select({
      email: organizationInvites.email,
      role: organizationInvites.role,
      organizationName: organizations.name,
    })
    .from(organizationInvites)
    .innerJoin(organizations, eq(organizationInvites.organizationId, organizations.id))
    .where(and(
      eq(organizationInvites.tokenHash, tokenHash),
      isNull(organizationInvites.acceptedAt),
      isNull(organizationInvites.revokedAt),
      gt(organizationInvites.expiresAt, new Date()),
      eq(organizations.status, 'active'),
    ))
    .limit(1)

  if (!invite) return <InvalidInvitation />
  const user = await getCurrentUser()
  const returnTo = `/admin/invites/accept?token=${inviteToken}`

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5 py-12">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Verifyam · Organisation invitation</p>
        <h1 className="text-2xl font-semibold">Join {invite.organizationName}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          You have been invited as a {invite.role.replaceAll('_', ' ')}. This invitation is valid for seven days and can only be accepted by the invited email address.
        </p>
      </header>
      <div className="rounded-md border border-border p-4 text-sm">
        <p className="text-muted-foreground">Invitation sent to</p>
        <p className="font-medium">{invite.email}</p>
      </div>
      {user && user.email.toLowerCase() === invite.email ? (
        <form action={acceptOrganizationInvite} className="flex flex-col gap-4">
          <input type="hidden" name="token" value={inviteToken} />
          <p className="text-sm text-muted-foreground">Signed in as {user.email}</p>
          <button className="rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground">
            Accept invitation
          </button>
        </form>
      ) : user ? (
        <div className="flex flex-col gap-3 rounded-md border border-border p-4">
          <p className="text-sm">
            You are signed in as <strong>{user.email}</strong>. Sign out and sign in with the invited address to accept this invitation.
          </p>
          <SignOutButton redirectTo={returnTo} />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Link href={`/sign-in?next=${encodeURIComponent(returnTo)}`} className="rounded-md bg-primary px-4 py-3 text-center text-sm font-medium text-primary-foreground">
            Sign in to accept
          </Link>
          <Link href={`/sign-up?next=${encodeURIComponent(returnTo)}`} className="text-center text-sm underline underline-offset-4">
            Create an account first
          </Link>
        </div>
      )}
    </main>
  )
}

function InvalidInvitation() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-5 py-12">
      <h1 className="text-2xl font-semibold">Invitation unavailable</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        This invitation is invalid, expired, revoked or has already been used. Ask the organisation administrator to issue a new invitation.
      </p>
      <Link href="/" className="text-sm font-medium underline underline-offset-4">Return to Verifyam</Link>
    </main>
  )
}
