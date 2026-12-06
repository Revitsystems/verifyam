export const SUPPORT_PHONE_DISPLAY = '+234 806 170 4042'
export const SUPPORT_PHONE_HREF = 'tel:+2348061704042'
export const SUPPORT_EMAIL = 'verifyamsupport@gmail.com'
export const SUPPORT_WHATSAPP_HREF = 'https://wa.me/2348061704042'

export function supportMailto(subject: string) {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`
}

export type NavLink = { href: string; label: string }

export const PRIMARY_NAV: NavLink[] = [
  { href: '/', label: 'Verify a product' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/manufacturers', label: 'For manufacturers' },
  { href: '/help', label: 'Help' },
  { href: '/contact', label: 'Contact' },
]

export const FOOTER_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: 'Verify',
    links: [
      { href: '/', label: 'Verify a product' },
      { href: '/how-it-works', label: 'How it works' },
      { href: '/how-it-works#results', label: 'Verification guide' },
      { href: '/report-a-product', label: 'Report a suspicious product' },
    ],
  },
  {
    title: 'For businesses',
    links: [
      { href: '/manufacturers', label: 'For manufacturers' },
      { href: '/manufacturers#apply', label: 'Apply as a manufacturer' },
      { href: '/admin/sign-in', label: 'Manufacturer sign in' },
      { href: '/help#manufacturers', label: 'Manufacturer documentation' },
    ],
  },
  {
    title: 'Help',
    links: [
      { href: '/help', label: 'Help centre' },
      { href: '/faq', label: 'FAQs' },
      { href: '/contact', label: 'Contact support' },
      { href: '/security', label: 'Security' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/terms', label: 'Terms of Use' },
      { href: '/privacy', label: 'Privacy Notice' },
      { href: '/acceptable-use', label: 'Acceptable Use' },
      { href: '/manufacturer-terms', label: 'Manufacturer Agreement' },
      { href: '/verification-disclaimer', label: 'Verification Limitations' },
    ],
  },
]

export const SUPPORT_TOPICS = [
  { value: 'verification-help', label: 'Product verification help' },
  { value: 'suspicious-product', label: 'Suspicious product report' },
  { value: 'manufacturer-onboarding', label: 'Manufacturer onboarding' },
  { value: 'account-access', label: 'Account or access issue' },
  { value: 'privacy-request', label: 'Privacy or data request' },
  { value: 'partnership', label: 'Partnership or business enquiry' },
  { value: 'other', label: 'Other' },
] as const

export type SupportTopic = (typeof SUPPORT_TOPICS)[number]['value']

export const REPORT_ISSUE_TYPES = [
  { value: 'code-not-recognised', label: 'Code was not recognised' },
  { value: 'already-checked', label: 'Code was already checked many times' },
  { value: 'packaging', label: 'Packaging looks different or tampered with' },
  { value: 'product-quality', label: 'Product looks, smells or works differently' },
  { value: 'adverse-reaction', label: 'Bad reaction or harm after use' },
  { value: 'seller', label: 'Concern about the seller' },
  { value: 'other', label: 'Something else' },
] as const

export type ReportIssueType = (typeof REPORT_ISSUE_TYPES)[number]['value']
