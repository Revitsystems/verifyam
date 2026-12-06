import type { Gtin } from '@/lib/gtin'

export type PublicProductData = {
  name: string
  brand: string | null
  category: string | null
  source: 'open-food-facts'
}

type OpenFoodFactsResponse = {
  status: number
  product?: {
    product_name?: string
    brands?: string
    categories?: string
  }
}

const LOOKUP_TIMEOUT_MS = 4000

export async function lookupPublicProduct(gtin: Gtin): Promise<PublicProductData | null> {
  const url = new URL(`https://world.openfoodfacts.org/api/v2/product/${gtin}`)
  url.searchParams.set('fields', 'product_name,brands,categories')

  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'ProductAuthenticity/1.0 (admin registration)' },
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
      cache: 'no-store',
    })
    if (!response.ok) return null

    const body = (await response.json()) as OpenFoodFactsResponse
    if (body.status !== 1 || !body.product?.product_name) return null

    return {
      name: body.product.product_name.trim(),
      brand: body.product.brands?.split(',')[0]?.trim() || null,
      category: body.product.categories?.split(',')[0]?.trim() || null,
      source: 'open-food-facts',
    }
  } catch {
    return null
  }
}
