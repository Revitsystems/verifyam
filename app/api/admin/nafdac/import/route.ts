import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { upsertNafdacRows } from '@/lib/nafdac'
import { decodeHtmlEntities, normalizeNafdacSubcategory } from '@/lib/nafdac-constants'
import { ALLOWED_NAFDAC_STATUSES, type ParsedNafdacRow } from '@/lib/nafdac-import'
import { getOrganizationContext, isPlatformOperator } from '@/lib/organizations'
import { isLikelyNafdacNrn, normalizeCode, stripNrnPrefixLabel } from '@/lib/verification-shared'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }
const MAX_BATCH_ROWS = 250

const optionalText = (maxLen: number) =>
  z
    .string()
    .nullable()
    .optional()
    .transform((value) => {
      if (!value) return null
      const cleaned = decodeHtmlEntities(value).trim().replace(/\s+/g, ' ')
      if (!cleaned || cleaned.toUpperCase() === 'N/A') return null
      return cleaned.slice(0, maxLen)
    })

const importRowSchema = z.object({
  nrn: z.string().min(1).max(60),
  productName: z.string().min(1).max(200),
  manufacturer: z.string().min(1).max(200),
  activeIngredients: optionalText(300),
  applicant: optionalText(200),
  category: optionalText(80),
  subcategory: z.string().max(120).nullable().optional(),
  presentation: optionalText(300),
  packSize: optionalText(120),
  country: optionalText(80),
  issueDate: optionalText(40),
  expiryDate: optionalText(40),
  status: z.enum(ALLOWED_NAFDAC_STATUSES).optional().default('active'),
})

const batchRequestSchema = z.object({
  rows: z.array(importRowSchema).min(1).max(MAX_BATCH_ROWS),
})

export async function POST(request: Request) {
  const context = await getOrganizationContext()
  if (!context) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401, headers: NO_STORE_HEADERS })
  }
  if (!(await isPlatformOperator(context))) {
    return NextResponse.json(
      { error: 'Platform operator access is required to import NAFDAC records.' },
      { status: 403, headers: NO_STORE_HEADERS },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const parsed = batchRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid batch payload. Send 1 to 250 valid NAFDAC entries per request.' },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  const deduplicated = new Map<string, ParsedNafdacRow>()
  const errors: string[] = []

  for (let i = 0; i < parsed.data.rows.length; i++) {
    const item = parsed.data.rows[i]
    const nrn = stripNrnPrefixLabel(item.nrn).toUpperCase().replace(/\s+/g, '')
    if (!isLikelyNafdacNrn(nrn)) {
      if (errors.length < 15) errors.push(`Batch row ${i + 1}: Invalid NAFDAC Reg. No. ("${item.nrn}").`)
      continue
    }

    const productName = decodeHtmlEntities(item.productName).trim().replace(/\s+/g, ' ').slice(0, 200)
    const manufacturer = decodeHtmlEntities(item.manufacturer).trim().replace(/\s+/g, ' ').slice(0, 200)
    if (!productName || !manufacturer) {
      if (errors.length < 15) errors.push(`Batch row ${i + 1} (${nrn}): Product name and manufacturer are required.`)
      continue
    }

    const nrnNormalized = normalizeCode(nrn)
    deduplicated.set(nrnNormalized, {
      nrn,
      nrnNormalized,
      productName,
      activeIngredients: item.activeIngredients ?? null,
      manufacturer,
      applicant: item.applicant ?? null,
      category: item.category ?? 'Food',
      subcategory: normalizeNafdacSubcategory(item.subcategory),
      presentation: item.presentation ?? null,
      packSize: item.packSize ?? null,
      country: item.country ?? null,
      issueDate: item.issueDate ?? null,
      expiryDate: item.expiryDate ?? null,
      status: item.status,
    })
  }

  const rows = Array.from(deduplicated.values())
  if (rows.length === 0) {
    return NextResponse.json(
      { importedCount: 0, errors: errors.length > 0 ? errors : ['No valid NAFDAC rows in batch.'] },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  await upsertNafdacRows(rows)
  revalidatePath('/admin/nafdac')

  return NextResponse.json({ importedCount: rows.length, errors }, { headers: NO_STORE_HEADERS })
}
