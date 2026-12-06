import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { SiteHeader } from '@/components/site-header'
import { getCurrentUser } from '@/lib/session'

type Props = { searchParams: Promise<{ next?: string | string[] }> }

export default async function SignInPage({ searchParams }: Props) {
  const { next } = await searchParams
  const requested = typeof next === 'string' ? next : '/account'
  const redirectTo = requested.startsWith('/') && !requested.startsWith('//') && !requested.includes('\\') ? requested : '/account'
  const user = await getCurrentUser()
  if (user) redirect(redirectTo)

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-5 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Sign in to Verifyam</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Sign in to see the products you have checked or continue to your organisation invitation.
          </p>
        </header>
        <AuthForm mode="sign-in" redirectTo={redirectTo} />
        <p className="text-sm text-muted-foreground">
          New to Verifyam?{' '}
          <Link href={`/sign-up?next=${encodeURIComponent(redirectTo)}`} className="font-medium text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </main>
    </div>
  )
}
