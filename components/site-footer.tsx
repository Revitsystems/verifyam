import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import {
  FOOTER_GROUPS,
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_HREF,
  SUPPORT_WHATSAPP_HREF,
  supportMailto,
} from '@/lib/site'

const linkClass =
  'inline-flex min-h-9 items-center text-sm text-muted-foreground transition-colors hover:text-foreground hover:underline underline-offset-4'

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-5">
          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title} className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-foreground">{group.title}</h2>
              <ul className="flex flex-col">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="col-span-2 flex flex-col gap-2 md:col-span-1">
            <h2 className="text-sm font-semibold text-foreground">Contact</h2>
            <ul className="flex flex-col">
              <li>
                <a href={SUPPORT_PHONE_HREF} className={linkClass}>
                  Call {SUPPORT_PHONE_DISPLAY}
                </a>
              </li>
              <li>
                <a href={supportMailto('Verifyam support request')} className={`${linkClass} break-all`}>
                  Email {SUPPORT_EMAIL}
                </a>
              </li>
              <li>
                <a href={SUPPORT_WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  WhatsApp support
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-border pt-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-2">
            <BrandMark className="size-6" />
            <span className="font-semibold text-foreground">Verifyam</span>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">
            Verifyam is an independent product verification and traceability service. A Verifyam code
            check is not, by itself, proof of official regulatory approval, product quality or an absence of
            tampering.
          </p>
        </div>
      </div>
    </footer>
  )
}
