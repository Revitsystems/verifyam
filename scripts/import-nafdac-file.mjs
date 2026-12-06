import fs from 'node:fs'
import pg from 'pg'

const FILE_PATH = process.argv[2] ?? 'C:/Users/HomePC/Documents/Some of the nafdacs files.txt'
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.')

const SUBCATEGORIES = [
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
]
const SUBCAT_MAP = new Map(SUBCATEGORIES.map((s) => [s.toLowerCase(), s]))

const decodeHtml = (v) =>
  String(v ?? '')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")

const clean = (v, max) => {
  const s = decodeHtml(v).trim().replace(/\s+/g, ' ')
  if (!s || s.toUpperCase() === 'N/A') return null
  return s.slice(0, max)
}

const EXCEL_MONTH_CORRUPTED = /^(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)-\d{1,2}$/i
const HYPHEN = /^[A-Z0-9]{1,3}(?:-[A-Z0-9]{1,8}){1,4}[A-Z0-9.-]?$/
const COMPACT = /^(?:[A-Z][0-9]{1,2}|[0-9]{2})[0-9]{4,7}[A-Z]?$/
const SLASH = /^[A-Z0-9]{1,8}(?:\/[A-Z0-9_-]{1,12}){1,4}$/

const isValidNrn = (n) => {
  if (!n || n === 'N/A' || EXCEL_MONTH_CORRUPTED.test(n) || !/\d{2}/.test(n)) return false
  return HYPHEN.test(n) || COMPACT.test(n) || SLASH.test(n)
}

const rawText = fs.readFileSync(FILE_PATH, 'utf8')
const chunks = rawText.replace(/^\uFEFF/, '').split(/\r?\n(?=\[)/g).map((c) => c.trim()).filter(Boolean)
const rawRows = chunks.flatMap((c) => JSON.parse(c)).map((x) => x.value ?? x)

const deduped = new Map()
let skipped = 0
for (const r of rawRows) {
  const nrn = String(r.nafdacnumber ?? '').trim().toUpperCase().replace(/\s+/g, '')
  if (!isValidNrn(nrn)) {
    skipped++
    continue
  }
  const productName = clean(r.productname, 200)
  const manufacturer = clean(r.manufacturer, 200) ?? clean(r.applicantname, 200)
  if (!productName || !manufacturer) {
    skipped++
    continue
  }
  const rawSub = decodeHtml(r.subcategory ?? '').trim().replace(/\s+/g, ' ')
  const subcategory = rawSub ? SUBCAT_MAP.get(rawSub.toLowerCase()) ?? rawSub : null
  const nrnNormalized = nrn.replace(/[\s-]+/g, '').toUpperCase()

  deduped.set(nrnNormalized, {
    nrn,
    nrnNormalized,
    productName,
    manufacturer,
    applicant: clean(r.applicantname, 200),
    category: clean(r.category, 80) ?? 'Food',
    subcategory,
    presentation: clean(r.presentation, 300),
    packSize: clean(r.packsize, 120),
    country: clean(r.country, 80),
    issueDate: clean(r.issuedate, 40),
    expiryDate: clean(r.expirydate, 40),
    status: 'active',
  })
}

const rows = Array.from(deduped.values())
console.log(`Parsed ${rawRows.length} raw rows -> ${rows.length} unique valid NRNs (${skipped} skipped).`)

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 })
const BATCH = 250
try {
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH)
    const values = []
    const placeholders = chunk.map((row, idx) => {
      const base = idx * 13
      values.push(
        row.nrn,
        row.nrnNormalized,
        row.productName,
        row.manufacturer,
        row.applicant,
        row.category,
        row.subcategory,
        row.presentation,
        row.packSize,
        row.country,
        row.issueDate,
        row.expiryDate,
        row.status,
      )
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13})`
    })

    await pool.query(
      `INSERT INTO nafdac_products
         (nrn, nrn_normalized, product_name, manufacturer, applicant, category, subcategory, presentation, pack_size, country, issue_date, expiry_date, status)
       VALUES ${placeholders.join(', ')}
       ON CONFLICT (nrn_normalized) DO UPDATE SET
         nrn = EXCLUDED.nrn,
         product_name = EXCLUDED.product_name,
         manufacturer = EXCLUDED.manufacturer,
         applicant = EXCLUDED.applicant,
         category = EXCLUDED.category,
         subcategory = EXCLUDED.subcategory,
         presentation = EXCLUDED.presentation,
         pack_size = EXCLUDED.pack_size,
         country = EXCLUDED.country,
         issue_date = EXCLUDED.issue_date,
         expiry_date = EXCLUDED.expiry_date,
         status = EXCLUDED.status,
         updated_at = now()`,
      values,
    )
  }

  const { rows: summary } = await pool.query(
    `SELECT category, count(*)::int AS total FROM nafdac_products GROUP BY category ORDER BY total DESC`,
  )
  console.log('Database NAFDAC category totals:', summary)
} finally {
  await pool.end()
}
