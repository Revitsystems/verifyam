import {
  InviteForm,
  ManufacturerOnboardingInviteForm,
  PlatformOperatorForm,
} from '@/components/invite-form'
import { pool } from '@/lib/db'
import {
  removeOrganizationMember,
  revokeOrganizationInvite,
  revokePlatformOperator,
  updateOrganizationMember,
} from '@/lib/organization-actions'
import {
  configuredPlatformAdminEmails,
  isPlatformOperator,
  requireOrganizationPermission,
} from '@/lib/organizations'

export default async function OrganizationTeamPage() {
  const context = await requireOrganizationPermission('manage_members')
  const operator = await isPlatformOperator(context)

  const { rows: members } = await pool.query<{
    id: string; user_id: string; name: string; email: string; role: string; status: string; joined_at: Date
  }>(
    `SELECT m.id, m.user_id, u.name, u.email, m.role, m.status, m.joined_at
       FROM organization_members m
       LEFT JOIN "user" u ON u.id = m.user_id
      WHERE m.organization_id = $1 AND m.status = 'active'
      ORDER BY CASE WHEN m.role = 'owner' THEN 0 ELSE 1 END, m.joined_at ASC`,
    [context.organization.id],
  )
  const { rows: invites } = await pool.query<{
    id: string; email: string; role: string; expires_at: Date; created_at: Date
  }>(
    `SELECT id, email, role, expires_at, created_at
       FROM organization_invites
      WHERE organization_id = $1 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()
      ORDER BY created_at DESC`,
    [context.organization.id],
  )

  const rootOperatorEmails = operator ? configuredPlatformAdminEmails() : []
  const delegatedOperators = operator
    ? (
        await pool.query<{
          id: string; email: string; granted_by: string; created_at: Date
        }>(
          `SELECT id, email, granted_by, created_at
             FROM platform_operators
            ORDER BY created_at DESC`,
        )
      ).rows
    : []
  const currentEmail = context.user.email.trim().toLowerCase()

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Organisation team</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Manage who can access {context.organization.name}. Access is restricted to this organisation; team members cannot see another manufacturer&apos;s products unless they belong to that organisation too.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-lg border border-border p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-semibold">Invite a team member</h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose the least access the person needs to do their work.</p>
        </div>
        <InviteForm />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Current members ({members.length})</h2>

        {/* Desktop & tablet table */}
        <div className="hidden overflow-x-auto rounded-lg border border-border md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Member</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((member) => (
                <tr key={member.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{member.name || 'Team member'}</p>
                    <p className="text-xs text-muted-foreground break-all">{member.email || member.user_id}</p>
                  </td>
                  <td className="px-4 py-3 capitalize">{member.role.replaceAll('_', ' ')}</td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{new Date(member.joined_at).toLocaleDateString('en-GB')}</td>
                  <td className="px-4 py-3">
                    {member.role === 'owner' || member.user_id === context.user.id ? (
                      <span className="text-xs text-muted-foreground">Protected</span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <form action={updateOrganizationMember} className="flex items-center gap-1.5">
                          <input type="hidden" name="memberId" value={member.id} />
                          <select
                            name="role"
                            defaultValue={member.role}
                            aria-label={`Role for ${member.email}`}
                            className="min-h-9 rounded border border-input bg-background px-2 py-1 text-xs"
                          >
                            <option value="administrator">Administrator</option>
                            <option value="product_manager">Product manager</option>
                            <option value="compliance_reviewer">Compliance reviewer</option>
                            <option value="read_only">Read only</option>
                          </select>
                          <button className="min-h-9 rounded border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted">Save</button>
                        </form>
                        <form action={removeOrganizationMember}>
                          <input type="hidden" name="memberId" value={member.id} />
                          <button className="min-h-9 rounded border border-destructive/40 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/10">Remove</button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile member cards */}
        <ul className="divide-y divide-border rounded-lg border border-border bg-card md:hidden">
          {members.map((member) => (
            <li key={member.id} className="flex flex-col gap-3 p-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium">{member.name || 'Team member'}</p>
                  <p className="text-xs text-muted-foreground break-all">{member.email || member.user_id}</p>
                </div>
                <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs capitalize">
                  {member.role.replaceAll('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Joined {new Date(member.joined_at).toLocaleDateString('en-GB')}
              </p>
              {member.role === 'owner' || member.user_id === context.user.id ? (
                <span className="text-xs text-muted-foreground">Protected</span>
              ) : (
                <div className="flex flex-col gap-2">
                  <form action={updateOrganizationMember} className="flex items-center gap-2">
                    <input type="hidden" name="memberId" value={member.id} />
                    <select
                      name="role"
                      defaultValue={member.role}
                      aria-label={`Role for ${member.email}`}
                      className="min-h-10 flex-1 rounded border border-input bg-background px-2.5 text-sm"
                    >
                      <option value="administrator">Administrator</option>
                      <option value="product_manager">Product manager</option>
                      <option value="compliance_reviewer">Compliance reviewer</option>
                      <option value="read_only">Read only</option>
                    </select>
                    <button className="min-h-10 rounded border border-border px-3 text-sm font-medium hover:bg-muted">Save</button>
                  </form>
                  <form action={removeOrganizationMember}>
                    <input type="hidden" name="memberId" value={member.id} />
                    <button className="min-h-10 w-full rounded border border-destructive/40 px-3 text-sm font-medium text-destructive hover:bg-destructive/10">
                      Remove member
                    </button>
                  </form>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Pending invitations ({invites.length})</h2>
        {invites.length === 0 ? (
          <p className="text-sm text-muted-foreground">There are no pending invitations.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {invites.map((invite) => (
              <li key={invite.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium break-all">{invite.email}</p>
                  <p className="text-xs capitalize text-muted-foreground">
                    {invite.role.replaceAll('_', ' ')} · Expires {new Date(invite.expires_at).toLocaleDateString('en-GB')}
                  </p>
                </div>
                <form action={revokeOrganizationInvite}>
                  <input type="hidden" name="inviteId" value={invite.id} />
                  <button className="min-h-10 rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">Revoke</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {operator && (
        <section className="flex flex-col gap-5 rounded-lg border border-border bg-card p-4 sm:p-5">
          <div>
            <h2 className="text-lg font-semibold">Platform operators (NAFDAC CSV &amp; reports)</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Operator-only: grant or revoke permission to upload NAFDAC CSVs, edit the shared NAFDAC registry, onboard new organisations, and review consumer reports. Root operators configured via <code className="font-mono text-xs">PLATFORM_ADMIN_EMAILS</code> cannot be removed here.
            </p>
          </div>

          <PlatformOperatorForm />

          <ul className="divide-y divide-border rounded-md border border-border bg-background">
            {rootOperatorEmails.map((rootEmail) => (
              <li key={rootEmail} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium break-all">{rootEmail}</p>
                  <p className="text-xs text-muted-foreground">Root operator · Configured via environment</p>
                </div>
                <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
                  Protected
                </span>
              </li>
            ))}
            {delegatedOperators
              .filter((item) => !rootOperatorEmails.includes(item.email.trim().toLowerCase()))
              .map((item) => {
                const isSelf = item.email.trim().toLowerCase() === currentEmail
                return (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium break-all">{item.email}</p>
                      <p className="text-xs text-muted-foreground break-all">
                        Granted by {item.granted_by} · {new Date(item.created_at).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                    {isSelf ? (
                      <span className="text-xs text-muted-foreground">Current user</span>
                    ) : (
                      <form action={revokePlatformOperator}>
                        <input type="hidden" name="operatorId" value={item.id} />
                        <button className="min-h-10 rounded border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10">
                          Revoke
                        </button>
                      </form>
                    )}
                  </li>
                )
              })}
            {rootOperatorEmails.length === 0 && delegatedOperators.length === 0 && (
              <li className="px-4 py-3 text-sm text-muted-foreground">
                Bootstrap operator access active for the sole organisation owner.
              </li>
            )}
          </ul>
        </section>
      )}

      {operator && (
        <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5">
          <div>
            <h2 className="text-lg font-semibold">Onboard a new manufacturer organisation</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Operator-only: generates a single-use link to register a separate manufacturer company with its own isolated catalogue.
            </p>
          </div>
          <ManufacturerOnboardingInviteForm />
        </section>
      )}
    </div>
  )
}
