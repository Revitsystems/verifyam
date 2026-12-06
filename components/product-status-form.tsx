import { updateProductStatusAction } from '@/app/admin/actions'
import { PRODUCT_STATUSES, PRODUCT_STATUS_LABELS } from '@/lib/admin/product-input'

export function ProductStatusForm({ productId, currentStatus }: { productId: string; currentStatus: string }) {
  return (
    <form action={updateProductStatusAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex flex-col">
        <label htmlFor="product-status" className="text-sm font-medium">
          Verification status
        </label>
        <select
          id="product-status"
          name="status"
          defaultValue={currentStatus}
          className="mt-1.5 min-h-11 rounded-md border border-input bg-background px-3 py-2 text-base text-foreground sm:text-sm"
        >
          {PRODUCT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {PRODUCT_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        className="min-h-11 w-full rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted sm:w-auto"
      >
        Save status
      </button>
    </form>
  )
}
