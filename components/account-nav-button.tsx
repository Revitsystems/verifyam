'use client'

import Link from 'next/link'
import { useSession } from '@/lib/auth-client'

export function AccountNavButton({
  variant = 'desktop',
  onNavigate,
}: {
  variant?: 'desktop' | 'mobile'
  onNavigate?: () => void
}) {
  const { data: session } = useSession()
  const user = session?.user as { role?: string } | undefined

  const target = user
    ? user.role === 'manufacturer'
      ? { href: '/admin', label: 'Console' }
      : { href: '/account', label: 'My checks' }
    : { href: '/sign-in', label: 'Sign in' }

  if (variant === 'mobile') {
    return (
      <Link
        href={target.href}
        onClick={onNavigate}
        className="mt-3 flex min-h-12 items-center justify-center rounded-md bg-primary px-4 text-base font-medium text-primary-foreground"
      >
        {target.label}
      </Link>
    )
  }

  return (
    <Link
      href={target.href}
      className="inline-flex min-h-11 items-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
    >
      {target.label}
    </Link>
  )
}
