'use client'

import { useActionState, useEffect, useState } from 'react'
import { createManufacturerInvite, type InviteFormState } from '@/lib/accounts'
import {
  createOrganizationInvite,
  grantPlatformOperator,
  type OrganizationInviteState,
  type PlatformOperatorState,
} from '@/lib/organization-actions'

const INITIAL_INVITE_STATE: OrganizationInviteState = { token: null, error: null }
const INITIAL_ORG_ONBOARDING_STATE: InviteFormState = { token: null, error: null }
const INITIAL_OPERATOR_STATE: PlatformOperatorState = { error: null, success: null }

export function InviteForm() {
  const [state, formAction, isPending] = useActionState(
    createOrganizationInvite,
    INITIAL_INVITE_STATE,
  )
  const [copied, setCopied] = useState(false)
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  const inviteUrl = state.token && origin
    ? `${origin}/admin/invites/accept?token=${state.token}`
    : null

  async function copyInviteUrl() {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <form action={formAction} className="flex flex-col gap-4 sm:max-w-lg">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Team member email
          <input name="email" type="email" required maxLength={254} placeholder="colleague@company.com" className="rounded-md border border-input bg-background px-3 py-2.5 font-normal" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Access role
          <select name="role" defaultValue="product_manager" className="rounded-md border border-input bg-background px-3 py-2.5 font-normal">
            <option value="administrator">Administrator</option>
            <option value="product_manager">Product manager</option>
            <option value="compliance_reviewer">Compliance reviewer</option>
            <option value="read_only">Read only</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-md bg-primary px-4 py-3 text-base font-medium text-primary-foreground disabled:opacity-60 sm:w-auto"
        >
          {isPending ? 'Creating link...' : 'Create invite link'}
        </button>
      </form>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      {inviteUrl && (
        <section
          aria-labelledby="invite-link-heading"
          className="flex flex-col gap-3 rounded-md border border-border p-4"
        >
          <h2 id="invite-link-heading" className="text-sm font-semibold">
            New invite link
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Copy and send this link to the invited colleague. It expires after 7 days and cannot be shown again once you leave this page.
          </p>
          <label htmlFor="invite-url" className="sr-only">
            Invite link
          </label>
          <input
            id="invite-url"
            readOnly
            value={inviteUrl}
            onFocus={(event) => event.currentTarget.select()}
            className="w-full break-all rounded-md border border-input bg-background px-3 py-2.5 font-mono text-xs text-foreground"
          />
          <button
            type="button"
            onClick={copyInviteUrl}
            className="rounded-md border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </section>
      )}
    </div>
  )
}

export function ManufacturerOnboardingInviteForm() {
  const [state, formAction, isPending] = useActionState(
    createManufacturerInvite,
    INITIAL_ORG_ONBOARDING_STATE,
  )
  const [copied, setCopied] = useState(false)
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  const inviteUrl = state.token && origin
    ? `${origin}/admin/sign-up?invite=${state.token}`
    : null

  async function copyInviteUrl() {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <form action={formAction}>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60"
        >
          {isPending ? 'Generating onboarding link...' : 'Generate new-organisation onboarding link'}
        </button>
      </form>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      {inviteUrl && (
        <div className="flex flex-col gap-3 rounded-md border border-border bg-background p-4">
          <p className="text-sm text-muted-foreground">
            Send this one-time link to the new company&apos;s owner. When they register, a separate isolated organisation will be created for them.
          </p>
          <input
            readOnly
            aria-label="New organisation onboarding link"
            value={inviteUrl}
            onFocus={(event) => event.currentTarget.select()}
            className="w-full break-all rounded-md border border-input bg-background px-3 py-2.5 font-mono text-xs text-foreground"
          />
          <button
            type="button"
            onClick={copyInviteUrl}
            className="self-start rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            {copied ? 'Copied' : 'Copy onboarding link'}
          </button>
        </div>
      )}
    </div>
  )
}

export function PlatformOperatorForm() {
  const [state, formAction, isPending] = useActionState(
    grantPlatformOperator,
    INITIAL_OPERATOR_STATE,
  )

  return (
    <div className="flex flex-col gap-3">
      <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-medium">
          Operator email
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            placeholder="teammate@company.com"
            className="min-h-11 rounded-md border border-input bg-background px-3 py-2 text-base font-normal sm:text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60 sm:shrink-0"
        >
          {isPending ? 'Granting...' : 'Grant operator access'}
        </button>
      </form>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
          {state.success}
        </p>
      )}
    </div>
  )
}
