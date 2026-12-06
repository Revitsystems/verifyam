'use client'

import { Menu, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { AccountNavButton } from '@/components/account-nav-button'
import { NavLinks } from '@/components/nav-links'
import type { NavLink } from '@/lib/site'

type MobileNavProps = {
  links: NavLink[]
}

export function MobileNav({ links }: MobileNavProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <div className="lg:hidden">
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

      {open && (
        <nav
          id={panelId}
          aria-label="Main"
          className="absolute inset-x-0 top-full border-b border-border bg-background px-5 pt-3 pb-5 shadow-sm"
        >
          <NavLinks links={links} variant="stack" onNavigate={() => setOpen(false)} />
          <AccountNavButton variant="mobile" onNavigate={() => setOpen(false)} />
        </nav>
      )}
    </div>
  )
}
