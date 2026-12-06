import { and, count, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { products, verificationLogs } from '@/lib/db/schema'
import { lookupNafdacByNrn } from '@/lib/nafdac'
import {
  encryptVerificationCode,
  hashVerificationCode,
  normalizeVerificationCode,
} from '@/lib/verification-code'
import {
  isLikelyNafdacNrn,
  MAX_CODE_LENGTH,
  MIN_CODE_LENGTH,
  type NafdacSummary,
  type PublicProduct,
  type VerificationOutcome,
  type VerificationResult,
} from '@/lib/verification-shared'

// This is a review signal, not proof of counterfeiting. Legitimate products can
// be scanned repeatedly; the consumer-facing result explicitly says so.
export const REPEAT_SCAN_THRESHOLD = 5

const RESULT_BY_STATUS: Record<string, VerificationResult> = {
  active: 'authentic',
  recalled: 'recalled',
  flagged: 'flagged',
}

// Unknown statuses fail closed so a bad row never reads as authentic.
export function resultForProductStatus(status: string): VerificationResult {
  return RESULT_BY_STATUS[status] ?? 'flagged'
}

async function countAllScans(codeHash: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(verificationLogs)
    .where(eq(verificationLogs.verificationCodeHash, codeHash))

  return row?.total ?? 0
}

export async function verifyProductCode(
  rawCode: string,
  userAgent: string | null,
  userId: string | null,
): Promise<VerificationOutcome> {
  const code = normalizeVerificationCode(rawCode)
  if (code.length < MIN_CODE_LENGTH || code.length > MAX_CODE_LENGTH) {
    return { code, checkedCode: code, result: 'not_found', product: null, nafdac: null, repeatScanCount: null }
  }

  // Secure secrets are deliberately required. Do not fall back to logging or
  // storing a submitted plaintext credential when deployment is misconfigured.
  const codeHash = hashVerificationCode(code)

  let [match] = await db
    .select({
      id: products.id,
      status: products.status,
      name: products.name,
      sku: products.sku,
      batchNumber: products.batchNumber,
      manufacturer: products.manufacturer,
      description: products.description,
      nafdacNumber: products.nafdacNumber,
      legacyVerificationCode: products.verificationCode,
    })
    .from(products)
    .where(eq(products.verificationCodeHash, codeHash))
    .limit(1)

  // Backward-compatible bridge for products not yet migrated. The printed
  // code remains valid; a successful lookup upgrades its stored representation.
  if (!match) {
    const [legacyMatch] = await db
      .select({
        id: products.id,
        status: products.status,
        name: products.name,
        sku: products.sku,
        batchNumber: products.batchNumber,
        manufacturer: products.manufacturer,
        description: products.description,
        nafdacNumber: products.nafdacNumber,
        legacyVerificationCode: products.verificationCode,
      })
      .from(products)
      .where(eq(products.verificationCode, code))
      .limit(1)

    if (legacyMatch) {
      const { encrypted, keyVersion } = encryptVerificationCode(code)
      const [upgraded] = await db
        .update(products)
        .set({
          verificationCodeHash: codeHash,
          verificationCodeEncrypted: encrypted,
          verificationCodeKeyVersion: keyVersion,
          verificationCode: null,
          updatedAt: new Date(),
        })
        .where(and(eq(products.id, legacyMatch.id), eq(products.verificationCode, code)))
        .returning({ id: products.id })

      match = legacyMatch
      void upgraded
    }
  }

  if (match) {
    const statusResult = resultForProductStatus(match.status)
    const nafdac = match.nafdacNumber ? await lookupNafdacByNrn(match.nafdacNumber) : null

    const product: PublicProduct = {
      name: match.name,
      sku: match.sku,
      batchNumber: match.batchNumber,
      manufacturer: match.manufacturer,
      description: match.description,
      nafdacNumber: match.nafdacNumber,
    }

    const [insertedLog] = await db
      .insert(verificationLogs)
      .values({
        productId: match.id,
        verificationCode: null,
        verificationCodeHash: codeHash,
        result: statusResult,
        userAgent: userAgent?.slice(0, 255) ?? null,
        userId,
      })
      .returning({ id: verificationLogs.id })

    // Count every attempt using only the keyed hash.
    const totalScans = statusResult === 'authentic' ? await countAllScans(codeHash) : null
    const isRepeatScan = totalScans !== null && totalScans > REPEAT_SCAN_THRESHOLD
    const result: VerificationResult = isRepeatScan ? 'flagged' : statusResult

    if (isRepeatScan) {
      await db.update(verificationLogs).set({ result }).where(eq(verificationLogs.id, insertedLog.id))
    }

    return {
      code,
      checkedCode: code,
      result,
      product,
      nafdac,
      repeatScanCount: isRepeatScan ? totalScans : null,
    }
  }

  // Fallback to local NAFDAC Greenbook registry lookup when code is an NRN.
  const nafdac: NafdacSummary | null = await lookupNafdacByNrn(code)
  const result: VerificationResult = nafdac
    ? nafdac.registered
      ? 'nafdac_registered'
      : 'nafdac_inactive'
    : isLikelyNafdacNrn(code)
      ? 'nafdac_not_registered'
      : 'not_found'

  await db.insert(verificationLogs).values({
    productId: null,
    verificationCode: null,
    verificationCodeHash: codeHash,
    result,
    userAgent: userAgent?.slice(0, 255) ?? null,
    userId,
  })

  return {
    code,
    checkedCode: code,
    result,
    product: null,
    nafdac,
    repeatScanCount: null,
  }
}
