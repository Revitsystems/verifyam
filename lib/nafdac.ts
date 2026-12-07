import { and, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm'
import { db } from '@/lib/db'
import { nafdacProducts } from '@/lib/db/schema'
import {
  decodeHtmlEntities,
  NAFDAC_CATEGORIES,
  NAFDAC_FOOD_SUBCATEGORIES,
  normalizeNafdacSubcategory,
} from '@/lib/nafdac-constants'
import type { ParsedNafdacRow } from '@/lib/nafdac-import'
import { normalizeCode, type NafdacSummary } from '@/lib/verification-shared'

export type NafdacRecord = typeof nafdacProducts.$inferSelect

export {
  decodeHtmlEntities,
  NAFDAC_CATEGORIES,
  NAFDAC_FOOD_SUBCATEGORIES,
  normalizeNafdacSubcategory,
}

const IMPORT_CHUNK_SIZE = 250

export async function upsertNafdacRows(rows: ParsedNafdacRow[]): Promise<number> {
  if (rows.length === 0) return 0

  for (let i = 0; i < rows.length; i += IMPORT_CHUNK_SIZE) {
    const chunk = rows.slice(i, i + IMPORT_CHUNK_SIZE)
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

  return rows.length
}

export function toNafdacSummary(record: NafdacRecord): NafdacSummary {
  return {
    nrn: record.nrn,
    productName: record.productName,
    activeIngredients: record.activeIngredients,
    manufacturer: record.manufacturer,
    applicant: record.applicant,
    category: record.category,
    subcategory: record.subcategory,
    presentation: record.presentation,
    packSize: record.packSize,
    country: record.country,
    expiryDate: record.expiryDate,
    status: record.status,
    registered: record.status === 'active',
  }
}

export async function lookupNafdacByNrn(rawNrn: string): Promise<NafdacSummary | null> {
  const normalized = normalizeCode(rawNrn)
  if (!normalized) return null

  const [record] = await db
    .select()
    .from(nafdacProducts)
    .where(eq(nafdacProducts.nrnNormalized, normalized))
    .limit(1)

  return record ? toNafdacSummary(record) : null
}

export async function listNafdacProducts(query?: string, limit = 100): Promise<NafdacRecord[]> {
  const { entries } = await queryNafdacRegistry({ query, limit })
  return entries
}

export type NafdacRegistryQuery = {
  query?: string
  category?: string
  subcategory?: string
  limit?: number
  offset?: number
}

export async function queryNafdacRegistry(options: NafdacRegistryQuery = {}) {
  const limit = Math.min(Math.max(options.limit ?? 100, 1), 250)
  const offset = Math.max(options.offset ?? 0, 0)
  const conditions: SQL[] = []

  const trimmed = options.query?.trim()
  if (trimmed) {
    const pattern = `%${trimmed}%`
    const normalizedPattern = `%${normalizeCode(trimmed)}%`
    conditions.push(
      or(
        ilike(nafdacProducts.nrn, pattern),
        ilike(nafdacProducts.nrnNormalized, normalizedPattern),
        ilike(nafdacProducts.productName, pattern),
        ilike(nafdacProducts.manufacturer, pattern),
        ilike(nafdacProducts.applicant, pattern),
        ilike(nafdacProducts.presentation, pattern),
        ilike(nafdacProducts.subcategory, pattern),
        ilike(nafdacProducts.activeIngredients, pattern),
      )!,
    )
  }

  if (options.category && options.category !== 'all') {
    conditions.push(eq(nafdacProducts.category, options.category))
  }

  if (options.subcategory && options.subcategory !== 'all') {
    conditions.push(eq(nafdacProducts.subcategory, options.subcategory))
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [entries, totalRows, categoryCounts, subcategoryCounts] = await Promise.all([
    db
      .select()
      .from(nafdacProducts)
      .where(whereClause)
      .orderBy(desc(nafdacProducts.updatedAt), nafdacProducts.productName)
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(nafdacProducts).where(whereClause),
    db
      .select({ category: nafdacProducts.category, total: count() })
      .from(nafdacProducts)
      .groupBy(nafdacProducts.category)
      .orderBy(nafdacProducts.category),
    db
      .select({
        subcategory: nafdacProducts.subcategory,
        total: count(),
      })
      .from(nafdacProducts)
      .where(sql`${nafdacProducts.subcategory} IS NOT NULL`)
      .groupBy(nafdacProducts.subcategory)
      .orderBy(nafdacProducts.subcategory),
  ])

  return {
    entries,
    total: totalRows[0]?.total ?? 0,
    categoryCounts,
    subcategoryCounts: subcategoryCounts
      .filter((item): item is { subcategory: string; total: number } => Boolean(item.subcategory)),
  }
}
