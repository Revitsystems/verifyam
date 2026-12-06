'use client'

import { Menu, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useState } from 'react'
import { SignOutButton } from '@/components/sign-out-button'
import { switchOrganization } from '@/lib/organization-actions'
import { cn } from '@/lib/utils'

export type AdminNavItem = {
  href: string
  label: string
}

export type OrgOption = {
  id: string
  name: string
}

export function AdminNav({
  links,
  roleLabel,
  userEmail,
  currentOrgId,
  organizations,
}: {
  links: AdminNavItem[]
  roleLabel: string
  userEmail: string
  currentOrgId: string
  organizations: OrgOption[]
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const panelId = useId()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <>
      {/* Desktop navigation */}
      <nav aria-label="Manufacturer" className="hidden items-center gap-2 lg:flex">
        <ul className="flex items-center gap-1 text-sm">
          {links.map((item) => {
            const active = isActive(item.href)
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-10 items-center rounded-md px-3 font-medium whitespace-nowrap transition-colors',
                    active
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                  )}
                >
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <span className="rounded-full border border-border bg-card px-2.5 py-1 text-xs capitalize text-muted-foreground whitespace-nowrap">
          {roleLabel}
        </span>

        {organizations.length > 1 && (
          <form action={switchOrganization} className="flex items-center gap-1.5">
            <label htmlFor="active-organisation-desktop" className="sr-only">
              Switch organisation
            </label>
            <select
              id="active-organisation-desktop"
              name="organizationId"
              defaultValue={currentOrgId}
              className="h-9 max-w-44 rounded-md border border-input bg-background px-2 text-xs"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
            <button className="h-9 rounded-md border border-border px-2.5 text-xs font-medium hover:bg-muted">
              Switch
            </button>
          </form>
        )}

        <span className="hidden max-w-44 truncate text-xs text-muted-foreground xl:inline" title={userEmail}>
          {userEmail}
        </span>

        <SignOutButton redirectTo="/admin/sign-in" />
      </nav>

      {/* Mobile & Tablet menu button */}
      <div className="flex items-center gap-2 lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground"
        >
          {open ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
          Menu
        </button>
      </div>

      {/* Mobile & Tablet collapsible drawer */}
      {open && (
        <nav
          id={panelId}
          aria-label="Manufacturer"
          className="absolute inset-x-0 top-full z-50 border-b border-border bg-background px-4 pt-3 pb-5 shadow-md lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {links.map((item) => {
              const active = isActive(item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 items-center rounded-md px-3 text-base font-medium transition-colors',
                      active
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>

          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="truncate">{userEmail}</span>
              <span className="rounded-full border border-border bg-card px-2.5 py-1 capitalize">{roleLabel}</span>
            </div>

            {organizations.length > 1 && (
              <form action={switchOrganization} className="flex items-center gap-2">
                <label htmlFor="active-organisation-mobile" className="sr-only">
                  Switch organisation
                </label>
                <select
                  id="active-organisation-mobile"
                  name="organizationId"
                  defaultValue={currentOrgId}
                  className="min-h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
                <button className="min-h-11 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted">
                  Switch
                </button>
              </form>
            )}

            <SignOutButton redirectTo="/admin/sign-in" />
          </div>
        </nav>
      )}
    </>
  )
}
