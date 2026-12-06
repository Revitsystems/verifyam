'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavLink } from '@/lib/site'
import { cn } from '@/lib/utils'

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
}

type NavLinksProps = {
  links: NavLink[]
  variant?: 'bar' | 'stack'
  onNavigate?: () => void
}

export function NavLinks({ links, variant = 'bar', onNavigate }: NavLinksProps) {
  const pathname = usePathname()

  return (
    <ul className={cn('flex', variant === 'bar' ? 'items-center gap-1' : 'flex-col gap-1')}>
      {links.map((link) => {
        const active = isActive(pathname, link.href)
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center rounded-md px-3 font-medium transition-colors',
                variant === 'bar' ? 'text-sm' : 'text-base',
                active
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              {link.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
