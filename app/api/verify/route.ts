import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { clientIdentifier, consumeRateLimit } from '@/lib/rate-limit'
import { verifyProductCode } from '@/lib/verification'
import { MAX_CODE_LENGTH, MIN_CODE_LENGTH, normalizeCode } from '@/lib/verification-shared'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }
const VERIFY_LIMIT = 30
const VERIFY_WINDOW_SECONDS = 60
const MAX_BODY_CHARACTERS = 1024

const verifyRequestSchema = z.object({
  code: z
    .string()
    .max(MAX_CODE_LENGTH)
    .transform(normalizeCode)
    .refine((code) => code.length >= MIN_CODE_LENGTH, 'Enter a valid verification code.'),
})

function invalidCodeResponse(status: number) {
  return NextResponse.json(
    { error: 'Enter a valid verification code.' },
    { status, headers: NO_STORE_HEADERS },
  )
}

export async function POST(request: Request) {
  try {
    const rateLimit = await consumeRateLimit(
      'verify',
      clientIdentifier(request.headers),
      VERIFY_LIMIT,
      VERIFY_WINDOW_SECONDS,
    )
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many checks. Wait a moment and try again.' },
        {
          status: 429,
          headers: { ...NO_STORE_HEADERS, 'Retry-After': String(rateLimit.retryAfterSeconds) },
        },
      )
    }

    const rawBody = await request.text()
    if (rawBody.length > MAX_BODY_CHARACTERS) return invalidCodeResponse(413)

    let body: unknown = null
    try {
      body = JSON.parse(rawBody)
    } catch {
      return invalidCodeResponse(400)
    }

    const parsed = verifyRequestSchema.safeParse(body)
    if (!parsed.success) return invalidCodeResponse(400)

    const session = await auth.api.getSession({ headers: request.headers })
    const outcome = await verifyProductCode(
      parsed.data.code,
      request.headers.get('user-agent'),
      session?.user.id ?? null,
    )
    return NextResponse.json(outcome, { headers: NO_STORE_HEADERS })
  } catch (error) {
    console.error('Product verification failed', error)
    return NextResponse.json(
      { error: 'We could not check this code right now. Please try again shortly.' },
      { status: 503, headers: NO_STORE_HEADERS },
    )
  }
}
