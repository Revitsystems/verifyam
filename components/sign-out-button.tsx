'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { signOut } from '@/lib/auth-client'

type SignOutButtonProps = {
  redirectTo: string
}

export function SignOutButton({ redirectTo }: SignOutButtonProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleSignOut() {
    startTransition(async () => {
      await signOut()
      router.push(redirectTo)
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
      className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60"
    >
      Sign out
    </button>
  )
}
