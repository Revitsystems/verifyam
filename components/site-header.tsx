import Link from 'next/link'
import { AccountNavButton } from '@/components/account-nav-button'
import { BrandMark } from '@/components/brand-mark'
import { MobileNav } from '@/components/mobile-nav'
import { NavLinks } from '@/components/nav-links'
import { PRIMARY_NAV } from '@/lib/site'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-foreground">
          <BrandMark />
          <span className="text-lg font-semibold tracking-tight">Verifyam</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          <NavLinks links={PRIMARY_NAV} />
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <AccountNavButton variant="desktop" />
        </div>

        <MobileNav links={PRIMARY_NAV} />
      </div>
    </header>
  )
}
