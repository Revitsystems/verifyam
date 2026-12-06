'use server'

import { and, eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireOrganizationPermission, requirePlatformOperator } from '@/lib/organizations'
import {
  isProductStatus,
  parseProductInput,
  readFormText,
  UUID_PATTERN,
  type ProductFormState,
} from '@/lib/admin/product-input'
import { db } from '@/lib/db'
import { nafdacProducts, products } from '@/lib/db/schema'
import { lookupNafdacByNrn, normalizeNafdacSubcategory } from '@/lib/nafdac'
import { parseNafdacBulkPayload } from '@/lib/nafdac-import'
import { lookupPublicProduct } from '@/lib/product-lookup'
import { createVerificationCredential } from '@/lib/verification-code'
import { isLikelyNafdacNrn, normalizeCode, stripNrnPrefixLabel } from '@/lib/verification-shared'

const UNIQUE_VIOLATION = '23505'
const GTIN_SERIAL_CONSTRAINT = 'products_gtin_serial_key'
const NAFDAC_STATUSES = new Set(['active', 'expired', 'revoked', 'suspended'])

export type NafdacFormState = {
  error?: string | null
  success?: string | null
}

export type NafdacBulkImportState = {
  importedCount?: number
  errors?: string[]
  message?: string | null
}

type DatabaseError = { code?: string; constraint?: string; cause?: DatabaseError }

function isDuplicateGtinSerial(error: unknown): boolean {
  const pgError = error as DatabaseError
  const cause = pgError.cause ?? pgError
  return cause.code === UNIQUE_VIOLATION && cause.constraint === GTIN_SERIAL_CONSTRAINT
}

export async function createProductAction(
  _previousState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const { user, organization } = await requireOrganizationPermission('manage_products')
  const parsed = parseProductInput(formData)
  if (!parsed.ok) return parsed.state

  const input = parsed.value
  let name = input.name
  if (!name && input.nafdacNumber) {
    const nafdacMatch = await lookupNafdacByNrn(input.nafdacNumber)
    name = nafdacMatch?.productName ?? null
  }
  if (!name) {
    const publicProduct = await lookupPublicProduct(input.gtin)
    name = publicProduct?.name ?? null
  }
  if (!name) {
    return {
      message: 'No NAFDAC or public catalogue entry was found. Enter the product name.',
      fieldErrors: { name: 'Required because this item was not found in the NAFDAC or GTIN catalogue.' },
      values: { ...Object.fromEntries(formData.entries()) as ProductFormState['values'] },
    }
  }

  // Fail before writing a product if the required credential secrets are missing.
  const credential = createVerificationCredential()

  let productId: string
  try {
    const [created] = await db
      .insert(products)
      .values({
        organizationId: organization.id,
        name,
        sku: input.sku,
        batchNumber: input.batchNumber,
        manufacturer: input.manufacturer,
        description: input.description,
        gtin: input.gtin,
        serialNumber: input.serialNumber,
        nafdacNumber: input.nafdacNumber,
        verificationCode: null,
        verificationCodeHash: credential.hash,
        verificationCodeEncrypted: credential.encrypted,
        verificationCodeKeyVersion: credential.keyVersion,
        status: 'active',
        userId: user.id,
      })
      .returning({ id: products.id })
    productId = created.id
  } catch (error) {
    if (isDuplicateGtinSerial(error)) {
      return {
        message: 'This GTIN and serial number are already registered.',
        fieldErrors: { serialNumber: 'Already registered for this GTIN.' },
        values: { ...Object.fromEntries(formData.entries()) as ProductFormState['values'] },
      }
    }
    throw error
  }

  revalidatePath('/admin')
  redirect(`/admin/products/${productId}`)
}

export async function updateProductStatusAction(formData: FormData): Promise<void> {
  const { organization } = await requireOrganizationPermission('review_products')
  const productId = readFormText(formData, 'productId')
  const status = readFormText(formData, 'status')
  if (!UUID_PATTERN.test(productId) || !isProductStatus(status)) return

  await db
    .update(products)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(products.id, productId), eq(products.organizationId, organization.id)))

  revalidatePath('/admin')
  revalidatePath(`/admin/products/${productId}`)
}

export async function upsertNafdacProductAction(
  _previousState: NafdacFormState,
  formData: FormData,
): Promise<NafdacFormState> {
  await requirePlatformOperator()

  const rawNrn = stripNrnPrefixLabel(readFormText(formData, 'nrn')).toUpperCase().replace(/\s+/g, '')
  const productName = readFormText(formData, 'productName')
  const activeIngredients = readFormText(formData, 'activeIngredients')
  const manufacturer = readFormText(formData, 'manufacturer')
  const applicant = readFormText(formData, 'applicant')
  const category = readFormText(formData, 'category') || 'Drugs'
  const subcategory = normalizeNafdacSubcategory(readFormText(formData, 'subcategory'))
  const presentation = readFormText(formData, 'presentation')
  const packSize = readFormText(formData, 'packSize')
  const country = readFormText(formData, 'country')
  const issueDate = readFormText(formData, 'issueDate')
  const expiryDate = readFormText(formData, 'expiryDate')
  const status = readFormText(formData, 'status') || 'active'

  if (!rawNrn || !isLikelyNafdacNrn(rawNrn)) {
    return { error: 'Enter a valid NAFDAC Reg. No. (for example 04-3275, A8-102316L, or KG/0006/B/IJU).' }
  }
  if (!productName || productName.length > 200) {
    return { error: 'Enter the registered product name (up to 200 characters).' }
  }
  if (!manufacturer || manufacturer.length > 200) {
    return { error: 'Enter the manufacturer name (up to 200 characters).' }
  }
  if (!NAFDAC_STATUSES.has(status)) {
    return { error: 'Select a valid registration status.' }
  }

  const nrnNormalized = normalizeCode(rawNrn)
  await db
    .insert(nafdacProducts)
    .values({
      nrn: rawNrn,
      nrnNormalized,
      productName,
      activeIngredients: activeIngredients || null,
      manufacturer,
      applicant: applicant || null,
      category: category.slice(0, 80),
      subcategory,
      presentation: presentation ? presentation.slice(0, 300) : null,
      packSize: packSize ? packSize.slice(0, 120) : null,
      country: country ? country.slice(0, 80) : null,
      issueDate: issueDate ? issueDate.slice(0, 40) : null,
      expiryDate: expiryDate ? expiryDate.slice(0, 40) : null,
      status,
    })
    .onConflictDoUpdate({
      target: nafdacProducts.nrnNormalized,
      set: {
        nrn: rawNrn,
        productName,
        activeIngredients: activeIngredients || null,
        manufacturer,
        applicant: applicant || null,
        category: category.slice(0, 80),
        subcategory,
        presentation: presentation ? presentation.slice(0, 300) : null,
        packSize: packSize ? packSize.slice(0, 120) : null,
        country: country ? country.slice(0, 80) : null,
        issueDate: issueDate ? issueDate.slice(0, 40) : null,
        expiryDate: expiryDate ? expiryDate.slice(0, 40) : null,
        status,
        updatedAt: new Date(),
      },
    })

  revalidatePath('/admin/nafdac')
  return { success: `Saved ${rawNrn} (${productName}) to the NAFDAC registry.` }
}

const IMPORT_CHUNK_SIZE = 250

export async function bulkImportNafdacAction(
  _previousState: NafdacBulkImportState,
  formData: FormData,
): Promise<NafdacBulkImportState> {
  await requirePlatformOperator()

  const uploadedFile = formData.get('file')
  let rawText = readFormText(formData, 'payload')
  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    if (uploadedFile.size > 10 * 1024 * 1024) {
      return { errors: ['File must be 10 MB or smaller.'] }
    }
    rawText = await uploadedFile.text()
  }

  const parsed = parseNafdacBulkPayload(rawText)
  if (parsed.rows.length === 0) {
    return {
      importedCount: 0,
      errors: parsed.errors.length > 0 ? parsed.errors : ['No valid rows to import.'],
    }
  }

  for (let i = 0; i < parsed.rows.length; i += IMPORT_CHUNK_SIZE) {
    const chunk = parsed.rows.slice(i, i + IMPORT_CHUNK_SIZE)
    await db
      .insert(nafdacProducts)
      .values(chunk)
      .onConflictDoUpdate({
        target: nafdacProducts.nrnNormalized,
        set: {
          nrn: sql`excluded.nrn`,
          productName: sql`excluded.product_name`,
          activeIngredients: sql`excluded.active_ingredients`,
          manufacturer: sql`excluded.manufacturer`,
          applicant: sql`excluded.applicant`,
          category: sql`excluded.category`,
          subcategory: sql`excluded.subcategory`,
          presentation: sql`excluded.presentation`,
          packSize: sql`excluded.pack_size`,
          country: sql`excluded.country`,
          issueDate: sql`excluded.issue_date`,
          expiryDate: sql`excluded.expiry_date`,
          status: sql`excluded.status`,
          updatedAt: new Date(),
        },
      })
  }

  revalidatePath('/admin/nafdac')
  return {
    importedCount: parsed.rows.length,
    errors: parsed.errors,
    message: `Imported or updated ${parsed.rows.length} NAFDAC ${parsed.rows.length === 1 ? 'entry' : 'entries'}${parsed.skippedCount > 0 ? ` (${parsed.skippedCount} incomplete/non-NRN rows skipped)` : ''}.`,
  }
}
