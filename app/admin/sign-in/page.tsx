import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { MANUFACTURER_ROLE } from '@/lib/auth'
import { getCurrentUser } from '@/lib/session'

export default async function ManufacturerSignInPage() {
  const user = await getCurrentUser()
  if (user) redirect(user.role === MANUFACTURER_ROLE ? '/admin' : '/account')

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 bg-background px-5 py-12 text-foreground">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          Verifyam manufacturers
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Sign in to register products</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Use the email and password for your manufacturer account.
        </p>
      </header>
      <AuthForm mode="sign-in" />
      <p className="text-sm text-muted-foreground">
        New manufacturer?{' '}
        <Link href="/admin/sign-up" className="font-medium text-foreground underline underline-offset-4">
          Use your invite link
        </Link>
      </p>
    </main>
  )
}
