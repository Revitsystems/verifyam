import { sql } from 'drizzle-orm'
import { pgTable, text, timestamp, uniqueIndex, uuid, integer, index, boolean, date } from 'drizzle-orm/pg-core'

export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  status: text('status').notNull().default('active'),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('organizations_slug_key').on(table.slug),
  index('organizations_created_by_idx').on(table.createdBy),
])

export const organizationMembers = pgTable('organization_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  role: text('role').notNull(),
  isPrimary: boolean('is_primary').notNull().default(false),
  status: text('status').notNull().default('active'),
  invitedBy: text('invited_by'),
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('organization_members_org_user_key').on(table.organizationId, table.userId),
  index('organization_members_user_idx').on(table.userId, table.status),
  index('organization_members_org_role_idx').on(table.organizationId, table.role, table.status),
  uniqueIndex('organization_members_one_primary_per_user_key').on(table.userId).where(sql`${table.isPrimary} = true AND ${table.status} = 'active'`),
])

export const organizationInvites = pgTable('organization_invites', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  email: text('email').notNull(),
  role: text('role').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  createdBy: text('created_by').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('organization_invites_org_created_idx').on(table.organizationId, table.createdAt),
  index('organization_invites_email_idx').on(table.email),
])

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    sku: text('sku').notNull(),
    batchNumber: text('batch_number').notNull(),
    manufacturer: text('manufacturer').notNull(),
    description: text('description'),
    gtin: text('gtin'),
    serialNumber: text('serial_number'),
    nafdacNumber: text('nafdac_number'),
    // Legacy plaintext column is retained temporarily for a safe rolling migration.
    verificationCode: text('verification_code'),
    verificationCodeHash: text('verification_code_hash'),
    verificationCodeEncrypted: text('verification_code_encrypted'),
    verificationCodeKeyVersion: integer('verification_code_key_version'),
    status: text('status').notNull(),
    userId: text('user_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('products_verification_code_key').on(table.verificationCode),
    uniqueIndex('products_verification_code_hash_key').on(table.verificationCodeHash).where(sql`${table.verificationCodeHash} is not null`),
    uniqueIndex('products_gtin_serial_key').on(table.gtin, table.serialNumber),
    index('products_organization_created_idx').on(table.organizationId, table.createdAt),
  ],
)

export const verificationLogs = pgTable('verification_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id'),
  verificationCode: text('verification_code'),
  verificationCodeHash: text('verification_code_hash'),
  result: text('result').notNull(),
  userAgent: text('user_agent'),
  userId: text('user_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('verification_logs_code_hash_idx').on(table.verificationCodeHash).where(sql`${table.verificationCodeHash} is not null`),
])

// Used for onboarding new, separate manufacturer organisations via /admin/sign-up?invite=...
// Staff joining an existing organisation use organization_invites via /admin/team.
export const manufacturerInvites = pgTable('manufacturer_invites', {
  id: uuid('id').primaryKey().defaultRandom(),
  tokenHash: text('token_hash').notNull().unique(),
  createdBy: text('created_by').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const nafdacProducts = pgTable(
  'nafdac_products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nrn: text('nrn').notNull(),
    nrnNormalized: text('nrn_normalized').notNull(),
    productName: text('product_name').notNull(),
    activeIngredients: text('active_ingredients'),
    manufacturer: text('manufacturer').notNull(),
    applicant: text('applicant'),
    category: text('category').notNull(),
    subcategory: text('subcategory'),
    presentation: text('presentation'),
    packSize: text('pack_size'),
    country: text('country'),
    issueDate: text('issue_date'),
    expiryDate: text('expiry_date'),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('nafdac_products_nrn_normalized_key').on(table.nrnNormalized),
    index('nafdac_products_category_sub_idx').on(table.category, table.subcategory),
  ],
)

export const supportMessages = pgTable('support_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  reference: text('reference').notNull().unique(),
  name: text('name'),
  email: text('email').notNull(),
  topic: text('topic').notNull(),
  productCode: text('product_code'),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'),
  userId: text('user_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('support_messages_created_idx').on(table.createdAt),
])

export const productReports = pgTable('product_reports', {
  id: uuid('id').primaryKey().defaultRandom(),
  reference: text('reference').notNull().unique(),
  productCode: text('product_code'),
  issueType: text('issue_type').notNull(),
  description: text('description').notNull(),
  purchaseLocation: text('purchase_location'),
  purchaseDate: date('purchase_date'),
  contactName: text('contact_name'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  status: text('status').notNull().default('new'),
  userId: text('user_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('product_reports_code_idx').on(table.productCode),
  index('product_reports_created_idx').on(table.createdAt),
])

export const platformOperators = pgTable('platform_operators', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull(),
  grantedBy: text('granted_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('platform_operators_email_lower_key').on(sql`lower(${table.email})`),
])
