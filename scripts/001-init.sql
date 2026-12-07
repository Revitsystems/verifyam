-- Better Auth core tables
CREATE TABLE IF NOT EXISTS "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  image text,
  role text DEFAULT 'consumer',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "session" (
  id text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  token text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS session_user_id_idx ON "session" ("userId");

CREATE TABLE IF NOT EXISTS "account" (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS account_user_id_idx ON "account" ("userId");

CREATE TABLE IF NOT EXISTS "verification" (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "rateLimit" (
  id text PRIMARY KEY,
  key text NOT NULL UNIQUE,
  count integer NOT NULL,
  "lastRequest" bigint NOT NULL
);

-- Multi-tenant organisations
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'closed')),
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS organizations_created_by_idx ON organizations (created_by);

CREATE TABLE IF NOT EXISTS organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner', 'administrator', 'product_manager', 'compliance_reviewer', 'read_only')),
  is_primary boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'removed')),
  invited_by text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organization_members_org_user_key UNIQUE (organization_id, user_id)
);
CREATE INDEX IF NOT EXISTS organization_members_user_idx ON organization_members (user_id, status);
CREATE INDEX IF NOT EXISTS organization_members_org_role_idx ON organization_members (organization_id, role, status);
CREATE UNIQUE INDEX IF NOT EXISTS organization_members_one_primary_per_user_key ON organization_members (user_id) WHERE is_primary = true AND status = 'active';

CREATE TABLE IF NOT EXISTS organization_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('administrator', 'product_manager', 'compliance_reviewer', 'read_only')),
  token_hash text NOT NULL UNIQUE,
  created_by text NOT NULL,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS organization_invites_org_created_idx ON organization_invites (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS organization_invites_email_idx ON organization_invites (email);

-- Application tables
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE RESTRICT,
  name text NOT NULL,
  sku text NOT NULL,
  batch_number text NOT NULL,
  manufacturer text NOT NULL,
  description text,
  gtin text,
  serial_number text,
  nafdac_number text,
  verification_code text,
  verification_code_hash text,
  verification_code_encrypted text,
  verification_code_key_version integer,
  status text NOT NULL,
  user_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS products_verification_code_key ON products (verification_code);
CREATE UNIQUE INDEX IF NOT EXISTS products_verification_code_hash_key ON products (verification_code_hash) WHERE verification_code_hash IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS products_gtin_serial_key ON products (gtin, serial_number);
CREATE INDEX IF NOT EXISTS products_user_id_idx ON products (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS products_organization_created_idx ON products (organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS verification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid,
  verification_code text,
  verification_code_hash text,
  result text NOT NULL,
  user_agent text,
  user_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS verification_logs_code_idx ON verification_logs (verification_code);
CREATE INDEX IF NOT EXISTS verification_logs_code_hash_idx ON verification_logs (verification_code_hash) WHERE verification_code_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS verification_logs_user_idx ON verification_logs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS verification_logs_product_idx ON verification_logs (product_id, created_at DESC);

CREATE TABLE IF NOT EXISTS manufacturer_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  created_by text NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nafdac_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nrn text NOT NULL,
  nrn_normalized text NOT NULL,
  product_name text NOT NULL,
  active_ingredients text,
  manufacturer text NOT NULL,
  applicant text,
  category text NOT NULL,
  subcategory text,
  presentation text,
  pack_size text,
  country text,
  issue_date text,
  expiry_date text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS nafdac_products_nrn_normalized_key ON nafdac_products (nrn_normalized);
CREATE INDEX IF NOT EXISTS nafdac_products_category_sub_idx ON nafdac_products (category, subcategory);

CREATE TABLE IF NOT EXISTS rate_limits (
  key text PRIMARY KEY,
  hits integer NOT NULL,
  window_start timestamptz NOT NULL
);

-- Support and safety reporting
CREATE TABLE IF NOT EXISTS support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  name text,
  email text NOT NULL,
  topic text NOT NULL,
  product_code text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  user_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_messages_created_idx ON support_messages (created_at DESC);

CREATE TABLE IF NOT EXISTS product_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  product_code text,
  issue_type text NOT NULL,
  description text NOT NULL,
  purchase_location text,
  purchase_date date,
  contact_name text,
  contact_email text,
  contact_phone text,
  status text NOT NULL DEFAULT 'new',
  user_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_reports_code_idx ON product_reports (product_code);
CREATE INDEX IF NOT EXISTS product_reports_created_idx ON product_reports (created_at DESC);

CREATE TABLE IF NOT EXISTS platform_operators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  granted_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS platform_operators_email_lower_key ON platform_operators (lower(email));
ALTER TABLE platform_operators ENABLE ROW LEVEL SECURITY;
