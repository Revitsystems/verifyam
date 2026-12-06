export const VERIFICATION_RESULTS = [
  'authentic',
  'not_found',
  'recalled',
  'flagged',
  'nafdac_registered',
  'nafdac_inactive',
  'nafdac_not_registered',
] as const
export type VerificationResult = (typeof VERIFICATION_RESULTS)[number]

export const MIN_CODE_LENGTH = 4
export const MAX_CODE_LENGTH = 64

export type NafdacSummary = {
  nrn: string
  productName: string
  activeIngredients: string | null
  manufacturer: string
  applicant: string | null
  category: string
  subcategory: string | null
  presentation: string | null
  packSize: string | null
  country: string | null
  expiryDate: string | null
  status: string
  registered: boolean
}

export type PublicProduct = {
  name: string
  sku: string
  batchNumber: string
  manufacturer: string
  description: string | null
  nafdacNumber: string | null
}

export type VerificationOutcome = {
  code: string
  result: VerificationResult
  product: PublicProduct | null
  nafdac: NafdacSummary | null
  repeatScanCount: number | null
  checkedCode?: string
}

const NRN_HYPHENATED_PATTERN = /^[A-Z0-9]{1,3}(?:-[A-Z0-9]{1,8}){1,4}[A-Z0-9.-]?$/
const NRN_COMPACT_PATTERN = /^(?:[A-Z][0-9]{1,2}|[0-9]{2})[0-9]{4,7}[A-Z]?$/
const NRN_SLASH_PATTERN = /^[A-Z0-9]{1,8}(?:\/[A-Z0-9_-]{1,12}){1,4}$/
const EXCEL_MONTH_CORRUPTED = /^(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)-\d{1,2}$/

const NRN_PREFIX_LABEL_PATTERN = /^(?:NAFDAC(?:\s+REG\.?\s*NO\.?)?|NRN)\s*[:#-]?\s*/i

export function stripNrnPrefixLabel(raw: string): string {
  return raw.trim().replace(NRN_PREFIX_LABEL_PATTERN, '').trim()
}

export function normalizeCode(raw: string): string {
  return stripNrnPrefixLabel(raw).replace(/[\s-]+/g, '').toUpperCase()
}

export function isLikelyNafdacNrn(raw: string): boolean {
  const cleaned = stripNrnPrefixLabel(raw).toUpperCase().replace(/\s+/g, '')
  if (!cleaned || cleaned === 'N/A' || EXCEL_MONTH_CORRUPTED.test(cleaned)) return false
  if (!/\d{2}/.test(cleaned)) return false
  return (
    NRN_HYPHENATED_PATTERN.test(cleaned) ||
    NRN_COMPACT_PATTERN.test(cleaned) ||
    NRN_SLASH_PATTERN.test(cleaned)
  )
}

export function extractCodeFromPayload(payload: string): string {
  const trimmed = payload.trim()
  try {
    const url = new URL(trimmed)
    if (!['http:', 'https:'].includes(url.protocol)) return trimmed
    const fragmentParams = new URLSearchParams(url.hash.slice(1))
    const extracted =
      fragmentParams.get('code') ??
      fragmentParams.get('nrn') ??
      url.searchParams.get('code') ??
      url.searchParams.get('nrn') ??
      url.searchParams.get('nafdac')
    return extracted && extracted.length <= MAX_CODE_LENGTH ? stripNrnPrefixLabel(extracted) : trimmed
  } catch {
    return stripNrnPrefixLabel(trimmed)
  }
}
