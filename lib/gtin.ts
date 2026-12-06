export type Gtin = string & { readonly __brand: 'Gtin' }

const VALID_LENGTHS = new Set([8, 12, 13, 14])

export function digitsOnly(input: string): string {
  return input.replace(/\D/g, '')
}

export function gtinCheckDigit(body: string): number {
  const sum = [...body]
    .reverse()
    .reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10
}

export function parseGtin(input: string): Gtin | null {
  const digits = digitsOnly(input)
  if (!VALID_LENGTHS.has(digits.length)) return null
  const body = digits.slice(0, -1)
  const checkDigit = Number(digits.slice(-1))
  return gtinCheckDigit(body) === checkDigit ? (digits as Gtin) : null
}

export function toGtin14(gtin: Gtin): string {
  return gtin.padStart(14, '0')
}
