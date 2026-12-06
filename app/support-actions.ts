'use server'

import { randomBytes } from 'node:crypto'
import { headers } from 'next/headers'
import { z } from 'zod'
import { pool } from '@/lib/db'
import { clientIdentifier, consumeRateLimit } from '@/lib/rate-limit'
import { getCurrentUser } from '@/lib/session'
import { REPORT_ISSUE_TYPES, SUPPORT_TOPICS } from '@/lib/site'

export type FormResult = {
  status: 'idle' | 'success' | 'error'
  message: string | null
  reference: string | null
  fieldErrors: Record<string, string>
}

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function createReference(prefix: string) {
  const bytes = randomBytes(8)
  let suffix = ''
  for (const byte of bytes) suffix += REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length]
  return `${prefix}-${suffix.slice(0, 4)}-${suffix.slice(4)}`
}

function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .transform((value) => (value === '' ? null : value))
}

function fieldErrorsFrom(error: z.ZodError) {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    errors[key] ??= issue.message
  }
  return errors
}

function failure(message: string, fieldErrors: Record<string, string> = {}): FormResult {
  return { status: 'error', message, reference: null, fieldErrors }
}

async function isRateLimited(scope: string, limit: number, windowSeconds: number) {
  const identifier = clientIdentifier(await headers())
  const outcome = await consumeRateLimit(scope, identifier, limit, windowSeconds)
  return !outcome.allowed
}

const topicValues = SUPPORT_TOPICS.map((topic) => topic.value) as [string, ...string[]]

const contactSchema = z.object({
  name: optionalText(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address so we can reply.').max(254),
  topic: z.enum(topicValues, { message: 'Choose the topic that best fits your message.' }),
  productCode: optionalText(64),
  message: z
    .string()
    .trim()
    .min(10, 'Tell us a little more (at least 10 characters).')
    .max(4000, 'Keep your message under 4,000 characters.'),
  consent: z.literal('on', { message: 'Confirm that you have read the privacy notice.' }),
})

export async function submitContactMessage(_prev: FormResult, formData: FormData): Promise<FormResult> {
  // Bots tend to fill every field, including this visually hidden one.
  if (formData.get('website')) {
    return failure('We could not send your message. Please try again.')
  }

  const parsed = contactSchema.safeParse({
    name: formData.get('name') ?? '',
    email: formData.get('email') ?? '',
    topic: formData.get('topic') ?? '',
    productCode: formData.get('productCode') ?? '',
    message: formData.get('message') ?? '',
    consent: formData.get('consent') ?? '',
  })

  if (!parsed.success) {
    return failure('Check the highlighted fields and try again.', fieldErrorsFrom(parsed.error))
  }

  if (await isRateLimited('contact-form', 5, 60 * 60)) {
    return failure(
      'You have sent several messages recently. Please wait a while, or call or WhatsApp us instead.',
    )
  }

  const user = await getCurrentUser()
  const reference = createReference('VC')
  const data = parsed.data

  try {
    await pool.query(
      `INSERT INTO support_messages (reference, name, email, topic, product_code, message, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [reference, data.name, data.email, data.topic, data.productCode, data.message, user?.id ?? null],
    )
  } catch {
    return failure('Your message was not sent because of a problem on our side. Please try again, or call or email us.')
  }

  return { status: 'success', message: null, reference, fieldErrors: {} }
}

const issueValues = REPORT_ISSUE_TYPES.map((issue) => issue.value) as [string, ...string[]]

function isRealIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function isNotFutureLagosDate(value: string): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ''
  const today = `${part('year')}-${part('month')}-${part('day')}`
  return value <= today
}

const reportSchema = z.object({
  productCode: optionalText(64),
  issueType: z.enum(issueValues, { message: 'Choose what made you concerned.' }),
  description: z
    .string()
    .trim()
    .min(10, 'Describe what you noticed (at least 10 characters).')
    .max(4000, 'Keep your description under 4,000 characters.'),
  purchaseLocation: optionalText(200),
  purchaseDate: z
    .string()
    .trim()
    .refine((value) => value === '' || isRealIsoDate(value), 'Enter a real calendar date.')
    .refine((value) => value === '' || isNotFutureLagosDate(value), 'The purchase date cannot be in the future.')
    .transform((value) => (value === '' ? null : value)),
  contactName: optionalText(120),
  contactEmail: z
    .string()
    .trim()
    .toLowerCase()
    .refine((value) => value === '' || z.email().safeParse(value).success, 'Enter a valid email address, or leave it blank.')
    .transform((value) => (value === '' ? null : value)),
  contactPhone: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\+?[0-9 ()-]{7,20}$/.test(value), 'Enter a valid phone number, or leave it blank.')
    .transform((value) => (value === '' ? null : value)),
})

export async function submitProductReport(_prev: FormResult, formData: FormData): Promise<FormResult> {
  if (formData.get('website')) {
    return failure('We could not send your report. Please try again.')
  }

  const parsed = reportSchema.safeParse({
    productCode: formData.get('productCode') ?? '',
    issueType: formData.get('issueType') ?? '',
    description: formData.get('description') ?? '',
    purchaseLocation: formData.get('purchaseLocation') ?? '',
    purchaseDate: formData.get('purchaseDate') ?? '',
    contactName: formData.get('contactName') ?? '',
    contactEmail: formData.get('contactEmail') ?? '',
    contactPhone: formData.get('contactPhone') ?? '',
  })

  if (!parsed.success) {
    return failure('Check the highlighted fields and try again.', fieldErrorsFrom(parsed.error))
  }

  if (await isRateLimited('product-report', 5, 60 * 60)) {
    return failure('You have sent several reports recently. Please wait a while, or call or WhatsApp us instead.')
  }

  const user = await getCurrentUser()
  const reference = createReference('VR')
  const data = parsed.data

  try {
    await pool.query(
      `INSERT INTO product_reports
        (reference, product_code, issue_type, description, purchase_location, purchase_date,
         contact_name, contact_email, contact_phone, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        reference,
        data.productCode?.toUpperCase() ?? null,
        data.issueType,
        data.description,
        data.purchaseLocation,
        data.purchaseDate,
        data.contactName,
        data.contactEmail,
        data.contactPhone,
        user?.id ?? null,
      ],
    )
  } catch {
    return failure('Your report was not sent because of a problem on our side. Please try again, or call or email us.')
  }

  return { status: 'success', message: null, reference, fieldErrors: {} }
}
