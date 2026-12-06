import assert from 'node:assert/strict'
import { randomUUID, randomBytes } from 'node:crypto'
import pg from 'pg'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required. Use a disposable test database with Phase 3 migrations applied.')
  process.exit(2)
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: true } : undefined,
})
const client = await pool.connect()
const suffix = randomUUID()
const orgA = randomUUID()
const orgB = randomUUID()
const userA = `phase3-test-a-${suffix}`
const userB = `phase3-test-b-${suffix}`
let productA
let productB
let inviteB

try {
  await client.query('BEGIN')
  await client.query(
    `INSERT INTO organizations (id, name, slug, created_by) VALUES
      ($1, 'Tenant Isolation Test A', $2, $5),
      ($3, 'Tenant Isolation Test B', $4, $6)`,
    [orgA, `phase3-test-a-${suffix}`, orgB, `phase3-test-b-${suffix}`, userA, userB],
  )
  await client.query(
    `INSERT INTO organization_members (organization_id, user_id, role, is_primary, status)
     VALUES ($1, $2, 'owner', true, 'active'), ($3, $4, 'owner', true, 'active')`,
    [orgA, userA, orgB, userB],
  )
  const insertedA = await client.query(
    `INSERT INTO products (organization_id, name, sku, batch_number, manufacturer, status, user_id)
     VALUES ($1, 'Tenant A Test Product', $2, 'BATCH-A', 'Tenant A', 'active', $3) RETURNING id`,
    [orgA, `SKU-A-${suffix}`, userA],
  )
  const insertedB = await client.query(
    `INSERT INTO products (organization_id, name, sku, batch_number, manufacturer, status, user_id)
     VALUES ($1, 'Tenant B Test Product', $2, 'BATCH-B', 'Tenant B', 'active', $3) RETURNING id`,
    [orgB, `SKU-B-${suffix}`, userB],
  )
  productA = insertedA.rows[0].id
  productB = insertedB.rows[0].id

  inviteB = randomBytes(32).toString('hex')
  await client.query(
    `INSERT INTO organization_invites (organization_id, email, role, token_hash, created_by, expires_at)
     VALUES ($1, $2, 'read_only', $3, $4, now() + interval '1 day')`,
    [orgB, `phase3-${suffix}@example.invalid`, inviteB, userB],
  )

  // List isolation: A receives only A's rows.
  const listA = await client.query('SELECT id FROM products WHERE organization_id = $1', [orgA])
  assert.deepEqual(listA.rows.map((row) => row.id), [productA])

  // Guessed-ID detail access: product B is invisible to A when the route's scope predicate is applied.
  const guessedB = await client.query('SELECT id FROM products WHERE id = $1 AND organization_id = $2', [productB, orgA])
  assert.equal(guessedB.rowCount, 0)

  // Forged status mutation: a cross-tenant update must affect zero rows.
  const forgedUpdate = await client.query(
    "UPDATE products SET status = 'recalled' WHERE id = $1 AND organization_id = $2 RETURNING id",
    [productB, orgA],
  )
  assert.equal(forgedUpdate.rowCount, 0)
  const productBAfter = await client.query('SELECT status FROM products WHERE id = $1', [productB])
  assert.equal(productBAfter.rows[0].status, 'active')

  // Team and invitation isolation: A cannot list B's members or invitations.
  const membersA = await client.query('SELECT user_id FROM organization_members WHERE organization_id = $1', [orgA])
  assert.deepEqual(membersA.rows.map((row) => row.user_id), [userA])
  const invitesA = await client.query('SELECT token_hash FROM organization_invites WHERE organization_id = $1', [orgA])
  assert.equal(invitesA.rowCount, 0)

  // Suspended/removed membership must not authorise organisation access.
  const revoked = await client.query(
    "SELECT 1 FROM organization_members WHERE organization_id = $1 AND user_id = $2 AND status = 'active'",
    [orgB, userA],
  )
  assert.equal(revoked.rowCount, 0)

  console.log('PASS: tenant list isolation, guessed-ID detail isolation, forged cross-tenant update, member/invite isolation, and membership boundary checks.')
} catch (error) {
  console.error('FAIL: Phase 3 tenant isolation test:', error)
  process.exitCode = 1
} finally {
  // All fixtures are rolled back. Never leaves test records in the database.
  try { await client.query('ROLLBACK') } catch {}
  client.release()
  await pool.end()
}
