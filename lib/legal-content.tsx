import Link from 'next/link'
import type { DocumentSection } from '@/components/document-page'
import { SUPPORT_EMAIL } from '@/lib/site'

export const LEGAL_UPDATED = '6 December 2026'

export const TERMS: DocumentSection[] = [
  { id: 'about', title: 'About these terms', body: <p>These terms apply when you use Verifyam to check a product, create an account or contact us. By using Verifyam you agree to them.</p> },
  { id: 'service', title: 'What Verifyam provides', body: <p>Verifyam compares a code you enter or scan with product records created by manufacturers and NAFDAC registry snapshots maintained on the platform, and shows the record and its current status. Checks are free for the public.</p> },
  { id: 'results', title: 'Relying on a result', body: <><p>A result reflects the information available to Verifyam at the time of the check. It is not a guarantee of quality, safety or regulatory approval.</p><p>See the <Link href="/verification-disclaimer" className="font-medium text-foreground underline underline-offset-4">Verification Limitations</Link> for detail.</p></> },
  { id: 'accounts', title: 'Your account', body: <p>Keep your sign-in details private. You are responsible for activity on your account. Tell us straight away if you think someone else has used it.</p> },
  { id: 'use', title: 'Acceptable use', body: <p>You must follow our <Link href="/acceptable-use" className="font-medium text-foreground underline underline-offset-4">Acceptable Use Policy</Link>. We may suspend access that breaks it.</p> },
  { id: 'liability', title: 'Liability', body: <p>To the extent the law allows, Verifyam is not liable for losses caused by relying on a result without also inspecting the product. Nothing in these terms limits rights you have under consumer protection law.</p> },
  { id: 'changes', title: 'Changes', body: <p>We may update these terms. The date at the top shows when they last changed.</p> },
]

export const PRIVACY: DocumentSection[] = [
  { id: 'collect', title: 'What we collect', body: <ul><li><strong>Checks:</strong> a keyed cryptographic hash of the checked code, the result, the time and your browser type (plaintext codes are not stored in check logs).</li><li><strong>Accounts:</strong> your name, email and a securely hashed password.</li><li><strong>Messages and reports:</strong> what you write and any contact details you choose to give.</li></ul> },
  { id: 'why', title: 'Why we use it', body: <ul><li>To show you a result and keep your check history.</li><li>To detect codes that are being copied or checked unusually often.</li><li>To reply to you and investigate reports.</li><li>To protect the service from abuse, for example by limiting repeated requests.</li></ul> },
  { id: 'sharing', title: 'Who we share it with', body: <p>Manufacturers can see check activity for their own organisation&apos;s products, but not who you are. We share report contents with the relevant manufacturer to investigate, and only share your contact details with your permission or when the law requires it. We do not sell personal data.</p> },
  { id: 'retention', title: 'How long we keep it', body: <p>We keep check logs and reports for as long as needed to detect counterfeiting and resolve issues, and delete account data when you ask us to close your account, unless the law requires us to keep it.</p> },
  { id: 'rights', title: 'Your rights', body: <p>You can ask to see, correct or delete your personal data, or object to how we use it. Send a privacy request through the <Link href="/contact?topic=privacy-request#send-message" className="font-medium text-foreground underline underline-offset-4">contact form</Link> or email {SUPPORT_EMAIL}.</p> },
]

export const ACCEPTABLE_USE: DocumentSection[] = [
  { id: 'allowed', title: 'What Verifyam is for', body: <p>Checking products you have bought or are thinking of buying, reporting suspicious products, and, for manufacturers, managing your own organisation&apos;s products.</p> },
  { id: 'not-allowed', title: 'What is not allowed', body: <ul><li>Automated or bulk checking of codes, or trying to guess valid codes.</li><li>Submitting false reports or impersonating a manufacturer.</li><li>Trying to access data, organisations or accounts that are not yours.</li><li>Interfering with the service, including attempts to bypass rate limits.</li></ul> },
  { id: 'enforcement', title: 'What happens if rules are broken', body: <p>We may block requests, suspend accounts and, where appropriate, report activity to the authorities.</p> },
]

export const MANUFACTURER_TERMS: DocumentSection[] = [
  { id: 'eligibility', title: 'Who can register', body: <p>Only businesses that make, own or are authorised to distribute the products they register. Accounts are created by invitation after review.</p> },
  { id: 'accuracy', title: 'Accurate records', body: <p>You are responsible for the accuracy of product names, SKUs, batch numbers, NAFDAC numbers and descriptions, and for updating a product&apos;s status promptly, including recalls.</p> },
  { id: 'codes', title: 'Verification codes', body: <p>Each code is unique to one product record. Print codes securely and do not reuse them. Tell us if you believe codes have been leaked or copied.</p> },
  { id: 'data', title: 'Check data', body: <p>You may see aggregated check activity for your organisation&apos;s products. You must not try to identify individual consumers from it.</p> },
  { id: 'termination', title: 'Suspension', body: <p>We may suspend an organisation or account that registers misleading records or breaks the Acceptable Use Policy.</p> },
]

export const VERIFICATION_LIMITS: DocumentSection[] = [
  { id: 'means', title: 'What a matching result means', body: <p>The code matches an active record created by a manufacturer on Verifyam, or a NAFDAC Registration Number in Verifyam&apos;s local NAFDAC registry snapshot.</p> },
  { id: 'does-not', title: 'What it does not mean', body: <ul><li>A Verifyam snapshot does not replace official confirmation directly from NAFDAC (greenbook.nafdac.gov.ng).</li><li>It does not confirm the product was stored or transported correctly.</li><li>It does not rule out a copied code on a fake product. That is why we flag codes checked unusually often.</li></ul> },
  { id: 'inspect', title: 'Always inspect the product', body: <p>Check the seal, packaging, expiry date and printing quality. If anything looks wrong, do not use it and <Link href="/report-a-product" className="font-medium text-foreground underline underline-offset-4">report it</Link>.</p> },
  { id: 'emergencies', title: 'Health and safety', body: <p>If a product may have caused harm, contact a medical professional and the relevant authority first. Verifyam is not an emergency service.</p> },
]

export const SECURITY: DocumentSection[] = [
  { id: 'protect', title: 'How we protect the service', body: <ul><li>Passwords are salted and hashed; verification codes are protected with keyed HMAC-SHA-256 hashes and AES-256-GCM encryption.</li><li>All traffic is encrypted over HTTPS and QR links carry codes in URL fragments to avoid HTTP log and referrer exposure.</li><li>Requests are rate limited to stop automated code guessing.</li><li>Organisation access is strictly scoped by membership and role-based permissions.</li></ul> },
  { id: 'report', title: 'Reporting a vulnerability', body: <p>If you find a security issue, email {SUPPORT_EMAIL} with &quot;Security&quot; in the subject. Please give us reasonable time to fix it before sharing it publicly, and do not access other people&apos;s data while testing.</p> },
  { id: 'phishing', title: 'Avoiding scams', body: <p>Verifyam will never ask for your password, bank details or payment to check a product. Only trust results shown on this website.</p> },
]
