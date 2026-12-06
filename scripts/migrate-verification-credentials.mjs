import pg from 'pg'
import {
  createCipheriv,
  createHmac,
  randomBytes,
} from 'node:crypto'

const { Pool } = pg
const APPLY = process.argv.includes('--apply')
const BATCH_SIZE = 500

function secret(name) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is required. Generate a 32-byte key with: openssl rand -base64 32`)
  const decoded = Buffer.from(value, 'base64')
  if (decoded.length !== 32) throw new Error(`${name} must decode to exactly 32 bytes.`)
  return decoded
}

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.')

const pepper = secret('VERIFICATION_CODE_PEPPER')
const encryptionKey = secret('VERIFICATION_CODE_ENCRYPTION_KEY_V1')
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 })

function normalize(code) {
  return code.replace(/[\s-]+/g, '').toUpperCase()
}

function hash(code) {
  return createHmac('sha256', pepper).update(normalize(code), 'utf8').digest('hex')
}

function encrypt(code) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey, iv)
  const ciphertext = Buffer.concat([cipher.update(normalize(code), 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${ciphertext.toString('base64url')}`
}

async function countRows(client, table, column) {
  const { rows } = await client.query(`SELECT count(*)::bigint AS total FROM ${table} WHERE ${column} IS NOT NULL`)
  return Number(rows[0].total)
}

async function migrateProducts() {
  let migrated = 0
  while (true) {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const { rows } = await client.query(
        `SELECT id, verification_code
           FROM products
          WHERE verification_code IS NOT NULL
          ORDER BY id
          LIMIT $1
          FOR UPDATE SKIP LOCKED`,
        [BATCH_SIZE],
      )
      if (rows.length === 0) {
        await client.query('COMMIT')
        break
      }

      for (const row of rows) {
        const code = normalize(row.verification_code)
        await client.query(
          `UPDATE products
              SET verification_code_hash = $1,
                  verification_code_encrypted = $2,
                  verification_code_key_version = 1,
                  verification_code = NULL,
                  updated_at = now()
            WHERE id = $3`,
          [hash(code), encrypt(code), row.id],
        )
      }
      await client.query('COMMIT')
      migrated += rows.length
      console.log(`Migrated ${migrated} product credentials`)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }
  return migrated
}

async function migrateLogs() {
  let migrated = 0
  while (true) {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const { rows } = await client.query(
        `SELECT id, verification_code
           FROM verification_logs
          WHERE verification_code IS NOT NULL
          ORDER BY id
          LIMIT $1
          FOR UPDATE SKIP LOCKED`,
        [BATCH_SIZE],
      )
      if (rows.length === 0) {
        await client.query('COMMIT')
        break
      }

      for (const row of rows) {
        await client.query(
          `UPDATE verification_logs
              SET verification_code_hash = $1,
                  verification_code = NULL
            WHERE id = $2`,
          [hash(row.verification_code), row.id],
        )
      }
      await client.query('COMMIT')
      migrated += rows.length
      console.log(`Migrated ${migrated} verification log entries`)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }
  return migrated
}

try {
  const client = await pool.connect()
  try {
    const productCount = await countRows(client, 'products', 'verification_code')
    const logCount = await countRows(client, 'verification_logs', 'verification_code')
    const orphanProducts = await client.query(
      `SELECT count(*)::bigint AS total
         FROM products
        WHERE verification_code IS NULL
          AND (verification_code_hash IS NULL OR verification_code_encrypted IS NULL OR verification_code_key_version IS NULL)`,
    )
    const duplicateCodes = await client.query(
      `SELECT regexp_replace(upper(verification_code), '[[:space:]-]+', '', 'g') AS normalized_code,
              count(*)::bigint AS total
         FROM products
        WHERE verification_code IS NOT NULL
        GROUP BY normalized_code
       HAVING count(*) > 1
        LIMIT 10`,
    )
    console.log(`Legacy product credentials: ${productCount}`)
    console.log(`Legacy verification log entries: ${logCount}`)
    console.log(`Products missing both legacy and complete protected credentials: ${orphanProducts.rows[0].total}`)
    console.log(`Normalised duplicate product codes (first 10): ${duplicateCodes.rows.length}`)
    if (duplicateCodes.rows.length) console.table(duplicateCodes.rows)
    if (Number(orphanProducts.rows[0].total) > 0 || duplicateCodes.rows.length > 0) {
      throw new Error('Preflight failed. Resolve incomplete credentials or duplicate normalised codes before applying the migration.')
    }
  } finally {
    client.release()
  }

  if (!APPLY) {
    console.log('\nDRY RUN ONLY. No data was changed. Re-run with --apply after a verified database backup.')
  } else {
    const productMigrated = await migrateProducts()
    const logsMigrated = await migrateLogs()
    const client = await pool.connect()
    try {
      const remainingProducts = await countRows(client, 'products', 'verification_code')
      const remainingLogs = await countRows(client, 'verification_logs', 'verification_code')
      const incompleteProducts = await client.query(
        `SELECT count(*)::bigint AS total FROM products
          WHERE verification_code_hash IS NULL
             OR verification_code_encrypted IS NULL
             OR verification_code_key_version IS NULL`,
      )
      const incompleteLogs = await client.query(
        `SELECT count(*)::bigint AS total FROM verification_logs
          WHERE verification_code_hash IS NULL`,
      )
      if (remainingProducts || remainingLogs || Number(incompleteProducts.rows[0].total) || Number(incompleteLogs.rows[0].total)) {
        throw new Error(`Migration incomplete: plaintext product values=${remainingProducts}, plaintext log values=${remainingLogs}, incomplete products=${incompleteProducts.rows[0].total}, incomplete logs=${incompleteLogs.rows[0].total}.`)
      }
      console.log(`\nMigration complete. Products: ${productMigrated}; logs: ${logsMigrated}.`)
      console.log('All credentials are protected and all legacy plaintext verification-code values are NULL.')
    } finally {
      client.release()
    }
  }
} finally {
  await pool.end()
}
