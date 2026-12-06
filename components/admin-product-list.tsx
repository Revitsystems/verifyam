import Link from 'next/link'
import { PRODUCT_STATUS_LABELS, type ProductStatus } from '@/lib/admin/product-input'
import type { products } from '@/lib/db/schema'

type ProductRow = typeof products.$inferSelect

export function AdminProductList({ products }: { products: ProductRow[] }) {
  if (products.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        No products registered yet.
      </p>
    )
  }

  return (
    <>
      {/* Desktop & tablet table */}
      <div className="hidden max-h-[34rem] overflow-auto rounded-md border border-border md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Registered products</caption>
          <thead className="sticky top-0 z-10 bg-muted text-muted-foreground shadow-sm">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Product</th>
              <th scope="col" className="px-4 py-3 font-medium">GTIN</th>
              <th scope="col" className="px-4 py-3 font-medium">Serial</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-t border-border hover:bg-muted/30">
                <td className="px-4 py-3">
                  <span className="font-medium text-foreground">{product.name}</span>
                  <span className="block text-xs text-muted-foreground">Batch {product.batchNumber}</span>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{product.gtin}</td>
                <td className="px-4 py-3 font-mono text-xs">{product.serialNumber}</td>
                <td className="px-4 py-3">
                  {PRODUCT_STATUS_LABELS[product.status as ProductStatus] ?? product.status}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    View
                    <span className="sr-only"> {product.name}</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <ul className="divide-y divide-border rounded-md border border-border bg-card md:hidden">
        {products.map((product) => (
          <li key={product.id} className="flex flex-col gap-3 p-4 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{product.name}</p>
                <p className="text-xs text-muted-foreground">Batch {product.batchNumber}</p>
              </div>
              <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs">
                {PRODUCT_STATUS_LABELS[product.status as ProductStatus] ?? product.status}
              </span>
            </div>
            <dl className="grid grid-cols-1 gap-1.5 text-xs text-muted-foreground">
              <div className="flex justify-between gap-2">
                <dt>GTIN</dt>
                <dd className="font-mono text-foreground">{product.gtin}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Serial</dt>
                <dd className="font-mono text-foreground">{product.serialNumber}</dd>
              </div>
            </dl>
            <Link
              href={`/admin/products/${product.id}`}
              className="inline-flex min-h-10 items-center justify-center rounded-md border border-border font-medium text-primary hover:bg-muted"
            >
              View product
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
