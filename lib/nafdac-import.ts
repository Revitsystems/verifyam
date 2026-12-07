import { decodeHtmlEntities, normalizeNafdacSubcategory } from '@/lib/nafdac-constants'
import { isLikelyNafdacNrn, normalizeCode, stripNrnPrefixLabel } from '@/lib/verification-shared'

export const ALLOWED_NAFDAC_STATUSES = ['active', 'expired', 'suspended', 'revoked'] as const
export type NafdacStatus = (typeof ALLOWED_NAFDAC_STATUSES)[number]

export type ParsedNafdacRow = {
  nrn: string
  nrnNormalized: string
  productName: string
  activeIngredients: string | null
  manufacturer: string
  applicant: string | null
  category: string
  subcategory: string | null
  presentation: string | null
  packSize: string | null
  country: string | null
  issueDate: string | null
  expiryDate: string | null
  status: NafdacStatus
}

export type BulkParseResult = {
  rows: ParsedNafdacRow[]
  errors: string[]
  skippedCount: number
}

const MAX_IMPORT_ROWS = 10000
const STATUS_SET = new Set<string>(ALLOWED_NAFDAC_STATUSES)

type RawInputRow = {
  nrn?: string
  productName?: string
  manufacturer?: string
  activeIngredients?: string
  applicant?: string
  category?: string
  subcategory?: string
  presentation?: string
  packSize?: string
  country?: string
  issueDate?: string
  expiryDate?: string
  status?: string
}

const FIELD_ALIASES: Record<string, keyof RawInputRow> = {
  nrn: 'nrn',
  nafdacno: 'nrn',
  nafdacnumber: 'nrn',
  nafdacregno: 'nrn',
  regno: 'nrn',
  registrationnumber: 'nrn',
  productname: 'productName',
  product: 'productName',
  name: 'productName',
  manufacturer: 'manufacturer',
  company: 'manufacturer',
  activeingredients: 'activeIngredients',
  ingredients: 'activeIngredients',
  applicant: 'applicant',
  applicantname: 'applicant',
  licenceholder: 'applicant',
  licenseholder: 'applicant',
  holder: 'applicant',
  category: 'category',
  subcategory: 'subcategory',
  presentation: 'presentation',
  packsize: 'packSize',
  country: 'country',
  issuedate: 'issueDate',
  expirydate: 'expiryDate',
  status: 'status',
}

function normalizeHeaderKey(key: string): string {
  return key.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
      continue
    }
    if (ch === ',' && !inQuotes) {
      cells.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }
  cells.push(current.trim())
  return cells
}

function parseCsvRecords(rawText: string): RawInputRow[] {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length < 2) return []

  const headers = parseCsvLine(lines[0]).map((header) => FIELD_ALIASES[normalizeHeaderKey(header)])
  return lines.slice(1).map((line) => {
    const cells = parseCsvLine(line)
    const row: RawInputRow = {}
    headers.forEach((field, index) => {
      if (field && cells[index] !== undefined) {
        row[field] = cells[index]
      }
    })
    return row
  })
}

function mapObjectToRawRow(item: unknown): RawInputRow {
  if (typeof item !== 'object' || item === null) return {}
  const candidate =
    'value' in item && typeof (item as { value?: unknown }).value === 'object' && (item as { value?: unknown }).value !== null
      ? (item as { value: Record<string, unknown> }).value
      : (item as Record<string, unknown>)

  const mapped: RawInputRow = {}
  for (const [key, value] of Object.entries(candidate)) {
    const field = FIELD_ALIASES[normalizeHeaderKey(key)]
    if (field && typeof value === 'string') {
      mapped[field] = value.trim()
    }
  }
  return mapped
}

function parseJsonRecords(rawText: string): RawInputRow[] | null {
  // Support concatenated JSON arrays (e.g. multiple Ninja Tables exports `[...]\n[...]`)
  const chunks = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n(?=\[)/g)
    .map((chunk) => chunk.trim())
    .filter(Boolean)

  const list: unknown[] = []
  try {
    if (chunks.length > 1) {
      for (const chunk of chunks) {
        const parsedChunk = JSON.parse(chunk)
        if (!Array.isArray(parsedChunk)) return null
        list.push(...parsedChunk)
      }
    } else {
      const parsed = JSON.parse(rawText) as unknown
      if (Array.isArray(parsed)) {
        list.push(...parsed)
      } else if (
        typeof parsed === 'object' &&
        parsed !== null &&
        Array.isArray((parsed as { items?: unknown }).items)
      ) {
        list.push(...(parsed as { items: unknown[] }).items)
      } else {
        return null
      }
    }
  } catch {
    return null
  }

  return list.map(mapObjectToRawRow)
}

function cleanText(value: string | undefined, maxLen: number): string | null {
  if (!value) return null
  const decoded = decodeHtmlEntities(value).trim().replace(/\s+/g, ' ')
  if (!decoded || decoded.toUpperCase() === 'N/A') return null
  return decoded.slice(0, maxLen)
}

function validateRow(
  raw: RawInputRow,
  rowNumber: number,
): { ok: true; row: ParsedNafdacRow } | { ok: false; skip?: boolean; error?: string } {
  const nrn = stripNrnPrefixLabel(raw.nrn ?? '').toUpperCase().replace(/\s+/g, '')
  if (!nrn || nrn === 'N/A') {
    return { ok: false, skip: true }
  }
  if (!isLikelyNafdacNrn(nrn)) {
    return {
      ok: false,
      error: `Row ${rowNumber}: Invalid or unsupported NAFDAC Reg. No. ("${raw.nrn ?? ''}").`,
    }
  }

  const productName = cleanText(raw.productName, 200)
  if (!productName) {
    return { ok: false, error: `Row ${rowNumber} (${nrn}): Product name is required.` }
  }

  const manufacturer = cleanText(raw.manufacturer, 200) ?? cleanText(raw.applicant, 200)
  if (!manufacturer) {
    return { ok: false, error: `Row ${rowNumber} (${nrn}): Manufacturer is required.` }
  }

  const rawStatus = (raw.status ?? 'active').trim().toLowerCase()
  if (raw.status && !STATUS_SET.has(rawStatus)) {
    return {
      ok: false,
      error: `Row ${rowNumber} (${nrn}): Unknown status "${raw.status}". Use active, expired, suspended, or revoked.`,
    }
  }
  const status: NafdacStatus = STATUS_SET.has(rawStatus) ? (rawStatus as NafdacStatus) : 'active'

  const category = cleanText(raw.category, 80) ?? 'Food'
  const subcategory = normalizeNafdacSubcategory(raw.subcategory)
  const presentation = cleanText(raw.presentation, 300)
  const packSize = cleanText(raw.packSize, 120)
  const country = cleanText(raw.country, 80)
  const issueDate = cleanText(raw.issueDate, 40)
  const expiryDate = cleanText(raw.expiryDate, 40)
  const activeIngredients = cleanText(raw.activeIngredients, 300)
  const applicant = cleanText(raw.applicant, 200)

  return {
    ok: true,
    row: {
      nrn,
      nrnNormalized: normalizeCode(nrn),
      productName,
      activeIngredients,
      manufacturer,
      applicant,
      category,
      subcategory,
      presentation,
      packSize,
      country,
      issueDate,
      expiryDate,
      status,
    },
  }
}

export function parseNafdacBulkPayload(rawText: string): BulkParseResult {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return { rows: [], errors: ['Paste CSV/JSON data or choose a file to import.'], skippedCount: 0 }
  }

  const isJson = trimmed.startsWith('[') || trimmed.startsWith('{')
  const rawRecords = isJson ? parseJsonRecords(trimmed) : parseCsvRecords(trimmed)

  if (rawRecords === null) {
    return {
      rows: [],
      errors: ['Invalid JSON format. Provide an array of objects, { "items": [...] }, or Ninja Tables JSON exports.'],
      skippedCount: 0,
    }
  }
  if (rawRecords.length === 0) {
    return {
      rows: [],
      errors: [
        'No rows found. Include a header row (e.g. nrn,product_name,manufacturer,category,subcategory,status) followed by data rows.',
      ],
      skippedCount: 0,
    }
  }
  if (rawRecords.length > MAX_IMPORT_ROWS) {
    return { rows: [], errors: [`Import is limited to ${MAX_IMPORT_ROWS} rows per batch.`], skippedCount: 0 }
  }

  const deduplicated = new Map<string, ParsedNafdacRow>()
  const errors: string[] = []
  let skippedCount = 0

  rawRecords.forEach((raw, index) => {
    const rowNumber = isJson ? index + 1 : index + 2
    const outcome = validateRow(raw, rowNumber)
    if (outcome.ok) {
      deduplicated.set(outcome.row.nrnNormalized, outcome.row)
      return
    }
    if (outcome.skip) {
      skippedCount++
      return
    }
    skippedCount++
    if (outcome.error && errors.length < 15) {
      errors.push(outcome.error)
    }
  })

  return { rows: Array.from(deduplicated.values()), errors, skippedCount }
}
