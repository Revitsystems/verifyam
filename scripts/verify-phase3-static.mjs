import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')
const [listPage, detailPage, actions, orgActions, orgLib, accountsLib, reportsPage, nafdacImportApi] = await Promise.all([
  read('app/admin/(protected)/page.tsx'),
  read('app/admin/(protected)/products/[id]/page.tsx'),
  read('app/admin/actions.ts'),
  read('lib/organization-actions.ts'),
  read('lib/organizations.ts'),
  read('lib/accounts.ts'),
  read('app/admin/(protected)/reports/page.tsx'),
  read('app/api/admin/nafdac/import/route.ts'),
])

// Manufacturer product reads must always be constrained by the active organisation.
assert.match(listPage, /where\(eq\(products\.organizationId,\s*organization\.id\)\)/)
assert.match(detailPage, /eq\(products\.id,\s*id\).*eq\(products\.organizationId,\s*context\.organization\.id\)/s)

// Mutating product actions must derive organisation from the session and scope the write.
assert.match(actions, /requireOrganizationPermission\('manage_products'\)/)
assert.match(actions, /requireOrganizationPermission\('review_products'\)/)
assert.match(actions, /eq\(products\.id,\s*productId\).*eq\(products\.organizationId,\s*organization\.id\)/s)

// Cross-tenant global surfaces must require platform operator privileges.
assert.match(actions, /upsertNafdacProductAction[\s\S]*?requirePlatformOperator\(\)/)
assert.match(actions, /bulkImportNafdacAction[\s\S]*?requirePlatformOperator\(\)/)
assert.match(accountsLib, /createManufacturerInvite[\s\S]*?requirePlatformOperator\(\)/)
assert.match(reportsPage, /requirePlatformOperator\(\)/)
assert.match(orgActions, /grantPlatformOperator[\s\S]*?requirePlatformOperator\(\)/)
assert.match(orgActions, /revokePlatformOperator[\s\S]*?requirePlatformOperator\(\)/)
assert.match(nafdacImportApi, /isPlatformOperator\(context\)/)
assert.match(nafdacImportApi, /status:\s*401/)
assert.match(nafdacImportApi, /status:\s*403/)

// Membership, invite, and switching mutations must be scoped to the active user's organisation/user.
assert.match(orgActions, /eq\(organizationInvites\.organizationId,\s*context\.organization\.id\)/)
assert.match(orgActions, /eq\(organizationMembers\.organizationId,\s*context\.organization\.id\)/)
assert.match(orgActions, /eq\(organizationMembers\.userId,\s*context\.user\.id\)/)
assert.match(orgActions, /eq\(organizations\.status,\s*'active'\)/)
assert.match(orgActions, /switchOrganization[\s\S]*?eq\(organizations\.status,\s*'active'\)/)
assert.match(orgActions, /\.for\('update'\)/)
assert.match(orgLib, /eq\(organizationMembers\.userId,\s*user\.id\)/)
assert.match(orgLib, /eq\(organizations\.status,\s*'active'\)/)

// Role policy is explicit and least-privilege for the five supported roles.
assert.match(orgLib, /product_manager: \['manage_products', 'view_products'\]/)
assert.match(orgLib, /compliance_reviewer: \['review_products', 'view_products'\]/)
assert.match(orgLib, /read_only: \['view_products'\]/)

console.log('PASS: Phase 3 static tenant-isolation, operator-gate, and role-policy assertions.')
