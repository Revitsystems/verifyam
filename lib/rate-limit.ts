import { createHash } from 'node:crypto'
import { pool } from '@/lib/db'

export type RateLimitOutcome = {
  allowed: boolean
  retryAfterSeconds: number
}

export function clientIdentifier(requestHeaders: Headers): string {
  // The platform appends the connecting address last. Earlier entries are
  // supplied by the client and cannot be trusted.
  const addresses =
    requestHeaders
      .get('x-forwarded-for')
      ?.split(',')
      .map((address) => address.trim())
      .filter(Boolean) ?? []
  return addresses.at(-1) ?? 'unknown'
}

export async function consumeRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitOutcome> {
  const key = `${scope}:${createHash('sha256').update(identifier).digest('hex')}`

  const { rows } = await pool.query<{ hits: number; retry_after: number }>(
    `INSERT INTO rate_limits (key, hits, window_start)
     VALUES ($1, 1, now())
     ON CONFLICT (key) DO UPDATE SET
       hits = CASE
         WHEN rate_limits.window_start <= now() - make_interval(secs => $2::double precision) THEN 1
         ELSE rate_limits.hits + 1
       END,
       window_start = CASE
         WHEN rate_limits.window_start <= now() - make_interval(secs => $2::double precision) THEN now()
         ELSE rate_limits.window_start
       END
     RETURNING
       hits,
       GREATEST(1, CEIL(EXTRACT(EPOCH FROM (window_start + make_interval(secs => $2::double precision) - now()))))::int AS retry_after`,
    [key, windowSeconds],
  )

  const { hits, retry_after } = rows[0]
  const allowed = hits <= limit
  return { allowed, retryAfterSeconds: allowed ? 0 : retry_after }
}
