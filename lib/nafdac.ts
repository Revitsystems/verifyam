import { and, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm'
import { db } from '@/lib/db'
import { nafdacProducts } from '@/lib/db/schema'
import { normalizeCode, type NafdacSummary } from '@/lib/verification-shared'

export type NafdacRecord = typeof nafdacProducts.$inferSelect

export const NAFDAC_CATEGORIES = [
  'Food',
  'Drugs',
  'Biologics',
  'Medical Devices',
  'Cosmetics',
  'Herbal',
] as const

export const NAFDAC_FOOD_SUBCATEGORIES = [
  'Bakery Wares',
  'Beverages',
  'Cereals and Cereal Products',
  'Confectionery',
  'Dairy Products and Analogues',
  'Edible Ices',
  'Eggs and Egg Products',
  'Farm Produce',
  'Fats and oils, and Fat Emulsions',
  'Fish and Fish Products',
  'Fruits and Vegetables',
  'Herbal Extracts with Vitamins',
  'Meat and Meat Products, Including Poultry and Game',
  'Nutritional Foodstuffs',
  'Prepared Foods',
  'Ready-to-Eat Savouries',
  'Salts, Spices, Soups, Sauces, Salads and Protein',
  'Salts, Spices, Soups, Sauces, Salads and Seasoning',
  'Sweeteners',
  'Vitamins & Minerals only',
  'Others',
  'N/A',
] as const

const SUBCATEGORY_CANONICAL_BY_KEY = new Map<string, string>(
  NAFDAC_FOOD_SUBCATEGORIES.map((label) => [label.toLowerCase(), label]),
)

export function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
}

export function normalizeNafdacSubcategory(raw: string | null | undefined): string | null {
  if (!raw) return null
  const cleaned = decodeHtmlEntities(raw).trim().replace(/\s+/g, ' ')
  if (!cleaned) return null
  return SUBCATEGORY_CANONICAL_BY_KEY.get(cleaned.toLowerCase()) ?? cleaned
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
