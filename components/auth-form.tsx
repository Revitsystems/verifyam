'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useState, useTransition, type FormEvent } from 'react'
import { createAccount, type AccountFormState } from '@/lib/accounts'
import { signIn } from '@/lib/auth-client'

type AccountType = 'consumer' | 'manufacturer'

type AuthFormProps =
  | { mode: 'sign-in'; redirectTo?: string }
  | { mode: 'sign-up'; accountType: AccountType; inviteToken: string | null; returnTo?: string }

const FIELD_CLASS =
  'mt-1.5 w-full rounded-md border border-input bg-background px-3 py-3 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'

const BUTTON_CLASS =
  'w-full rounded-md bg-primary px-4 py-3 text-base font-medium text-primary-foreground disabled:opacity-60'

const INITIAL_SIGN_UP_STATE: AccountFormState = {
  error: null,
  values: { name: '', email: '' },
}

export function AuthForm(props: AuthFormProps) {
  if (props.mode === 'sign-up') {
    return <SignUpForm accountType={props.accountType} inviteToken={props.inviteToken} returnTo={props.returnTo} />
  }
  return <SignInForm redirectTo={props.redirectTo} />
}

function SignUpForm({
  accountType,
  inviteToken,
  returnTo,
}: {
  accountType: AccountType
  inviteToken: string | null
  returnTo?: string
}) {
  const [state, formAction, isPending] = useActionState(createAccount, INITIAL_SIGN_UP_STATE)
  const isManufacturer = accountType === 'manufacturer'

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="accountType" value={accountType} />
      {inviteToken && <input type="hidden" name="inviteToken" value={inviteToken} />}
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}

      <div className="flex flex-col">
        <label htmlFor="sign-up-name" className="text-sm font-medium">
          {isManufacturer ? 'Company or contact name' : 'Name'}
        </label>
        <input
          id="sign-up-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          maxLength={100}
          defaultValue={state.values.name}
          className={FIELD_CLASS}
        />
      </div>

      <div className="flex flex-col">
        <label htmlFor="sign-up-email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="sign-up-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          defaultValue={state.values.email}
          className={FIELD_CLASS}
        />
      </div>

      <div className="flex flex-col">
        <label htmlFor="sign-up-password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="sign-up-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          required
          aria-describedby="sign-up-password-hint"
          className={FIELD_CLASS}
        />
        <p id="sign-up-password-hint" className="mt-1.5 text-xs text-muted-foreground">
          At least 10 characters.
        </p>
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={isPending} className={BUTTON_CLASS}>
        {isPending ? 'Creating account...' : 'Create account'}
      </button>
    </form>
  )
}

function SignInForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')

    setError(null)
    startTransition(async () => {
      const result = await signIn.email({ email, password })

      if (result.error) {
        setError(
          result.error.status === 429
            ? 'Too many attempts. Wait a minute and try again.'
            : 'Email or password is incorrect.',
        )
        return
      }

      router.push(redirectTo ?? '/account')
      router.refresh()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col">
        <label htmlFor="sign-in-email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="sign-in-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          className={FIELD_CLASS}
        />
      </div>

      <div className="flex flex-col">
        <label htmlFor="sign-in-password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="sign-in-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={FIELD_CLASS}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <button type="submit" disabled={isPending} className={BUTTON_CLASS}>
        {isPending ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  )
}
