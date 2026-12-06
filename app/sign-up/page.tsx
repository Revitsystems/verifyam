import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { SiteHeader } from '@/components/site-header'
import { MANUFACTURER_ROLE } from '@/lib/auth'
import { getCurrentUser } from '@/lib/session'

type Props = { searchParams: Promise<{ next?: string | string[] }> }

export default async function SignUpPage({ searchParams }: Props) {
  const { next } = await searchParams
  const requested = typeof next === 'string' ? next : '/account'
  const returnTo = requested.startsWith('/') && !requested.startsWith('//') && !requested.includes('\\') ? requested : '/account'
  const user = await getCurrentUser()
  if (user) redirect(user.role === MANUFACTURER_ROLE ? '/admin' : returnTo)

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-5 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Create your Verifyam account</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Create an account to accept your organisation invitation or keep a record of the products you check.
          </p>
        </header>
        <AuthForm mode="sign-up" accountType="consumer" inviteToken={null} returnTo={returnTo} />
        <div className="flex flex-col gap-3 text-sm text-muted-foreground">
          <p>
            Already have an account?{' '}
            <Link href={`/sign-in?next=${encodeURIComponent(returnTo)}`} className="font-medium text-foreground underline underline-offset-4">
              Sign in
            </Link>
          </p>
          <p>
            Make products?{' '}
            <Link href="/admin/sign-up" className="font-medium text-foreground underline underline-offset-4">
              Manufacturer sign-up
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
