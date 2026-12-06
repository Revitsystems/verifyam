import { Mail, MessageCircle, Phone } from 'lucide-react'
import type { Metadata } from 'next'
import { ContactForm } from '@/components/contact-form'
import { PageIntro, PublicShell, Section } from '@/components/public-page'
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_HREF,
  SUPPORT_WHATSAPP_HREF,
  supportMailto,
} from '@/lib/site'

export const metadata: Metadata = {
  title: 'Contact support',
  description: 'Call, email or WhatsApp Verifyam support, or send us a message.',
}

const CHANNELS = [
  {
    icon: Phone,
    label: 'Call us',
    value: SUPPORT_PHONE_DISPLAY,
    href: SUPPORT_PHONE_HREF,
    external: false,
  },
  {
    icon: MessageCircle,
    label: 'WhatsApp',
    value: 'Chat with support',
    href: SUPPORT_WHATSAPP_HREF,
    external: true,
  },
  {
    icon: Mail,
    label: 'Email',
    value: SUPPORT_EMAIL,
    href: supportMailto('Verifyam support request'),
    external: false,
  },
]

export default function ContactPage() {
  return (
    <PublicShell>
      <PageIntro
        eyebrow="Support"
        title="Contact Verifyam"
        description="Reach us the way that suits you. For a suspicious product, the report form helps us act faster."
      />
      <Section>
        <ul className="grid gap-4 md:grid-cols-3">
          {CHANNELS.map((channel) => (
            <li key={channel.label}>
              <a
                href={channel.href}
                target={channel.external ? '_blank' : undefined}
                rel={channel.external ? 'noopener noreferrer' : undefined}
                className="flex min-h-20 items-center gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary"
              >
                <channel.icon aria-hidden="true" className="size-6 shrink-0 text-primary" />
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold">{channel.label}</span>
                  <span className="break-all text-sm text-muted-foreground">{channel.value}</span>
                </span>
                {channel.external && <span className="sr-only">(opens in a new tab)</span>}
              </a>
            </li>
          ))}
        </ul>
      </Section>
      <Section
        id="send-message"
        title="Send us a message"
        description="You will get a reference number straight away. Please do not include passwords, card numbers or medical records."
        className="border-t border-border"
      >
        <div className="max-w-3xl">
          <ContactForm />
        </div>
      </Section>
    </PublicShell>
  )
}
