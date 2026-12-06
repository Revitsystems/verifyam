-- Run after drizzle/migrations/0003_organizations_and_memberships.sql.
-- These queries are read-only and should return zero for the first two checks,
-- except for products with genuinely orphaned legacy user ownership that need manual review.

-- Active manufacturer accounts without an active organisation membership.
SELECT u.id, u.email, u.name
FROM "user" u
WHERE u.role = 'manufacturer'
  AND NOT EXISTS (
    SELECT 1 FROM organization_members m
    WHERE m.user_id = u.id AND m.status = 'active'
  );

-- Existing products that could not be assigned to an organisation automatically.
SELECT p.id, p.name, p.user_id, p.manufacturer
FROM products p
WHERE p.organization_id IS NULL
ORDER BY p.created_at;

-- Memberships with invalid roles or statuses (should return no rows).
SELECT id, organization_id, user_id, role, status
FROM organization_members
WHERE role NOT IN ('owner', 'administrator', 'product_manager', 'compliance_reviewer', 'read_only')
   OR status NOT IN ('active', 'suspended', 'removed');

-- Products assigned to organisations that no longer exist (should return no rows).
SELECT p.id, p.organization_id
FROM products p
LEFT JOIN organizations o ON o.id = p.organization_id
WHERE p.organization_id IS NOT NULL AND o.id IS NULL;

-- Duplicate active memberships for the same user and organisation (should return no rows).
SELECT organization_id, user_id, count(*)
FROM organization_members
WHERE status = 'active'
GROUP BY organization_id, user_id
HAVING count(*) > 1;

-- Users with active memberships should have exactly one primary organisation.
SELECT user_id, count(*) AS primary_count
FROM organization_members
WHERE status = 'active' AND is_primary = true
GROUP BY user_id
HAVING count(*) <> 1;

-- Every active organisation should have at least one active owner.
SELECT o.id, o.name
FROM organizations o
WHERE o.status = 'active'
  AND NOT EXISTS (
    SELECT 1 FROM organization_members m
    WHERE m.organization_id = o.id AND m.status = 'active' AND m.role = 'owner'
  );
