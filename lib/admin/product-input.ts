import { digitsOnly, parseGtin, type Gtin } from '@/lib/gtin'
import { isLikelyNafdacNrn, stripNrnPrefixLabel } from '@/lib/verification-shared'

export const PRODUCT_STATUSES = ['active', 'recalled', 'flagged'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  active: 'Active',
  recalled: 'Recalled',
  flagged: 'Flagged for review',
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const SERIAL_PATTERN = /^[A-Za-z0-9-]{1,64}$/

export type ProductField =
  | 'name'
  | 'sku'
  | 'batchNumber'
  | 'manufacturer'
  | 'description'
  | 'gtin'
  | 'serialNumber'
  | 'nafdacNumber'

export type ProductFormState = {
  message?: string
  fieldErrors?: Partial<Record<ProductField, string>>
  values?: Partial<Record<ProductField, string>>
}

export type ProductInput = {
  name: string | null
  sku: string
  batchNumber: string
  manufacturer: string
  description: string | null
  gtin: Gtin
  serialNumber: string
  nafdacNumber: string | null
}

type ParsedProductInput = { ok: true; value: ProductInput } | { ok: false; state: ProductFormState }

export function readFormText(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

export function isProductStatus(value: string): value is ProductStatus {
  return (PRODUCT_STATUSES as readonly string[]).includes(value)
}

export function parseProductInput(formData: FormData): ParsedProductInput {
  const values = {
    name: readFormText(formData, 'name'),
    sku: readFormText(formData, 'sku'),
    batchNumber: readFormText(formData, 'batchNumber'),
    manufacturer: readFormText(formData, 'manufacturer'),
    description: readFormText(formData, 'description'),
    gtin: readFormText(formData, 'gtin'),
    serialNumber: readFormText(formData, 'serialNumber'),
    nafdacNumber: readFormText(formData, 'nafdacNumber'),
  }
  const fieldErrors: NonNullable<ProductFormState['fieldErrors']> = {}

  if (values.name.length > 120) fieldErrors.name = 'Keep the name under 120 characters.'
  if (!values.sku || values.sku.length > 64) fieldErrors.sku = 'Enter a SKU of up to 64 characters.'
  if (!values.batchNumber || values.batchNumber.length > 64) {
    fieldErrors.batchNumber = 'Enter a batch number of up to 64 characters.'
  }
  if (!values.manufacturer || values.manufacturer.length > 120) {
    fieldErrors.manufacturer = 'Enter the manufacturer name.'
  }
  if (values.description.length > 1000) fieldErrors.description = 'Keep the description under 1000 characters.'

  const gtin = parseGtin(digitsOnly(values.gtin))
  if (!gtin) {
    fieldErrors.gtin = 'Enter a valid GTIN: 8, 12, 13 or 14 digits with a correct check digit.'
  }

  const serialNumber = values.serialNumber.toUpperCase()
  if (!SERIAL_PATTERN.test(serialNumber)) {
    fieldErrors.serialNumber = 'Use letters, numbers and hyphens only (up to 64 characters).'
  }

  const nafdacCleaned = values.nafdacNumber
    ? stripNrnPrefixLabel(values.nafdacNumber).toUpperCase().replace(/\s+/g, '')
    : ''
  if (nafdacCleaned && !isLikelyNafdacNrn(nafdacCleaned)) {
    fieldErrors.nafdacNumber = 'Enter a valid NAFDAC Reg. No. (for example 04-3275 or A4-3489).'
  }

  if (!gtin || Object.keys(fieldErrors).length > 0) {
    return { ok: false, state: { message: 'Check the highlighted fields.', fieldErrors, values } }
  }

  return {
    ok: true,
    value: {
      name: values.name || null,
      sku: values.sku,
      batchNumber: values.batchNumber,
      manufacturer: values.manufacturer,
      description: values.description || null,
      gtin,
      serialNumber,
      nafdacNumber: nafdacCleaned || null,
    },
  }
}
