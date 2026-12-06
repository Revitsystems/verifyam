import { ProductRegistrationForm } from '@/components/product-registration-form'
import { requireOrganizationPermission } from '@/lib/organizations'

export default async function RegisterProductPage() {
  await requireOrganizationPermission('manage_products')

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-balance">Register a product</h1>
        <p className="text-sm text-muted-foreground">
          The GTIN and serial number together identify one physical item, so each item can only be registered once.
        </p>
      </header>
      <ProductRegistrationForm />
    </div>
  )
}
