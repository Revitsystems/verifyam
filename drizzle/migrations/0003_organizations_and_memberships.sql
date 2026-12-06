-- Verifyam Phase 3: multi-tenant manufacturer organisations and memberships.
-- Additive migration: existing users, products, QR credentials and verification logs are retained.
BEGIN;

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

ALTER TABLE products ADD COLUMN IF NOT EXISTS organization_id uuid;
DO $$ BEGIN
  ALTER TABLE products ADD CONSTRAINT products_organization_id_fkey
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE INDEX IF NOT EXISTS products_organization_created_idx ON products (organization_id, created_at DESC);

-- Create one organisation for each existing manufacturer account that does not yet belong to one.
INSERT INTO organizations (name, slug, created_by)
SELECT COALESCE(NULLIF(trim(u.name), ''), 'Manufacturer'),
       'legacy-' || substr(md5(u.id), 1, 16),
       u.id
FROM "user" u
WHERE u.role = 'manufacturer'
  AND NOT EXISTS (SELECT 1 FROM organization_members m WHERE m.user_id = u.id AND m.status = 'active')
ON CONFLICT (slug) DO NOTHING;

-- Make each migrated manufacturer the owner and primary member of their legacy organisation.
INSERT INTO organization_members (organization_id, user_id, role, is_primary, status)
SELECT o.id, o.created_by, 'owner', true, 'active'
FROM organizations o
JOIN "user" u ON u.id = o.created_by AND u.role = 'manufacturer'
WHERE o.slug LIKE 'legacy-%'
  AND NOT EXISTS (
    SELECT 1 FROM organization_members m
    WHERE m.organization_id = o.id AND m.user_id = o.created_by
  )
ON CONFLICT (organization_id, user_id) DO NOTHING;

-- Preserve existing product ownership while moving access control to organisation scope.
UPDATE products p
SET organization_id = m.organization_id
FROM organization_members m
WHERE p.organization_id IS NULL
  AND p.user_id = m.user_id
  AND m.status = 'active';

COMMIT;
