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
