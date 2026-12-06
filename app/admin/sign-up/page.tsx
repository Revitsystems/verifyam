import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { anyManufacturerExists, MANUFACTURER_ROLE } from '@/lib/auth'
import { getCurrentUser } from '@/lib/session'

type ManufacturerSignUpPageProps = {
  searchParams: Promise<{ invite?: string | string[] }>
}

export default async function ManufacturerSignUpPage({ searchParams }: ManufacturerSignUpPageProps) {
  const user = await getCurrentUser()
  if (user) redirect(user.role === MANUFACTURER_ROLE ? '/admin' : '/account')

  const { invite } = await searchParams
  const inviteToken = typeof invite === 'string' && invite.length > 0 ? invite : null
  const isFirstManufacturer = !(await anyManufacturerExists())
  const canSignUp = inviteToken !== null || isFirstManufacturer

  const heading = !canSignUp
    ? 'An invite is required'
    : inviteToken
      ? 'Create your manufacturer account'
      : 'Create the first manufacturer account'

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 bg-background px-5 py-12 text-foreground">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          Verifyam manufacturers
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{heading}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {canSignUp
            ? 'Your account registers products and generates their QR labels.'
            : 'Manufacturer accounts are created from an invite link sent by an existing manufacturer.'}
        </p>
      </header>

      {canSignUp && <AuthForm mode="sign-up" accountType="manufacturer" inviteToken={inviteToken} />}

      <p className="text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/admin/sign-in" className="font-medium text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </main>
  )
}
