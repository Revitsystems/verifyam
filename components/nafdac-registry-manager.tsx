'use client'

import { useActionState, useState } from 'react'
import {
  bulkImportNafdacAction,
  upsertNafdacProductAction,
  type NafdacBulkImportState,
  type NafdacFormState,
} from '@/app/admin/actions'
import { NAFDAC_CATEGORIES, NAFDAC_FOOD_SUBCATEGORIES } from '@/lib/nafdac-constants'

const INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm'

const INITIAL_STATE: NafdacFormState = {}
const INITIAL_BULK_STATE: NafdacBulkImportState = {}

const CSV_TEMPLATE = [
  'nrn,product_name,manufacturer,applicant,category,subcategory,presentation,country,expiry_date,status',
  'A8-102316L,OZIGEO FOODS SOY MILK POWDER,GEORGE SOFT STIR FOODS LIMITED,GEORGE SOFT STIR FOODS LTD,Food,Cereals and Cereal Products,soy powder in a food grade polythene pouch,Nigeria,19/12/2024,active',
].join('\n')

export function NafdacRegistryForm() {
  const [state, formAction, isPending] = useActionState(upsertNafdacProductAction, INITIAL_STATE)
  const [category, setCategory] = useState<string>('Food')

  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-md border border-border bg-card p-4 sm:grid-cols-2 sm:p-5"
    >
      <div className="sm:col-span-2">
        <h2 className="text-lg font-medium">Add or update NAFDAC entry</h2>
        <p className="text-xs text-muted-foreground">
          If the NAFDAC Reg. No. already exists in your local registry, submitting updates that record.
        </p>
      </div>

      {state.error && (
        <p role="alert" className="rounded-md border border-destructive px-3 py-2 text-sm text-destructive sm:col-span-2">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm text-foreground sm:col-span-2">
          {state.success}
        </p>
      )}

      <div>
        <label htmlFor="nafdac-nrn" className="text-sm font-medium">
          NAFDAC Reg. No. *
        </label>
        <input
          id="nafdac-nrn"
          name="nrn"
          required
          placeholder="A8-102316L or 04-3275"
          className={`${INPUT_CLASS} font-mono uppercase`}
        />
      </div>

      <div>
        <label htmlFor="nafdac-product-name" className="text-sm font-medium">
          Product name *
        </label>
        <input
          id="nafdac-product-name"
          name="productName"
          required
          placeholder="OZIGEO FOODS SOY MILK POWDER"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="nafdac-manufacturer" className="text-sm font-medium">
          Manufacturer *
        </label>
        <input
          id="nafdac-manufacturer"
          name="manufacturer"
          required
          placeholder="GEORGE SOFT STIR FOODS LIMITED"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="nafdac-applicant" className="text-sm font-medium">
          Applicant name
        </label>
        <input
          id="nafdac-applicant"
          name="applicant"
          placeholder="Optional"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="nafdac-category" className="text-sm font-medium">
          Category
        </label>
        <select
          id="nafdac-category"
          name="category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className={INPUT_CLASS}
        >
          {NAFDAC_CATEGORIES.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="nafdac-subcategory" className="text-sm font-medium">
          Food &amp; product subcategory
        </label>
        <select
          id="nafdac-subcategory"
          name="subcategory"
          defaultValue=""
          className={INPUT_CLASS}
        >
          <option value="">{category === 'Food' ? 'Select food subcategory...' : 'Optional / None'}</option>
          {NAFDAC_FOOD_SUBCATEGORIES.map((sub) => (
            <option key={sub} value={sub}>{sub}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="nafdac-presentation" className="text-sm font-medium">
          Presentation
        </label>
        <input
          id="nafdac-presentation"
          name="presentation"
          placeholder="e.g. soy powder in a food grade polythene pouch"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="nafdac-ingredients" className="text-sm font-medium">
          Active ingredients (for drugs/herbals)
        </label>
        <input
          id="nafdac-ingredients"
          name="activeIngredients"
          placeholder="Optional"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="nafdac-country" className="text-sm font-medium">
          Country
        </label>
        <input
          id="nafdac-country"
          name="country"
          defaultValue="Nigeria"
          placeholder="Nigeria"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="nafdac-expiry" className="text-sm font-medium">
          Expiry date
        </label>
        <input
          id="nafdac-expiry"
          name="expiryDate"
          placeholder="DD/MM/YYYY"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="nafdac-pack-size" className="text-sm font-medium">
          Pack size
        </label>
        <input
          id="nafdac-pack-size"
          name="packSize"
          placeholder="e.g. 1L;3L;5L"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="nafdac-status" className="text-sm font-medium">
          Registration status
        </label>
        <select id="nafdac-status" name="status" defaultValue="active" className={INPUT_CLASS}>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="suspended">Suspended</option>
          <option value="revoked">Revoked</option>
        </select>
      </div>

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 w-full rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60 sm:w-auto"
        >
          {isPending ? 'Saving...' : 'Save NAFDAC entry'}
        </button>
      </div>
    </form>
  )
}

export function NafdacBulkImportForm() {
  const [state, formAction, isPending] = useActionState(bulkImportNafdacAction, INITIAL_BULK_STATE)
  const [payload, setPayload] = useState('')

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
        <div>
          <h2 className="text-lg font-medium">Bulk import (CSV, JSON, or NAFDAC export)</h2>
          <p className="text-xs text-muted-foreground">
            Upload a `.csv`, `.json`, or NAFDAC `.txt` export file (up to 10 MB / 10,000 rows) or paste rows below.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPayload(CSV_TEMPLATE)}
          className="min-h-10 shrink-0 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
        >
          Insert CSV template
        </button>
      </div>

      {state.message && (
        <p
          role="status"
          className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm text-foreground"
        >
          {state.message}
        </p>
      )}

      {state.errors && state.errors.length > 0 && (
        <div
          role="alert"
          className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-foreground"
        >
          <p className="font-medium">Some rows could not be imported:</p>
          <ul className="mt-1 list-disc pl-4">
            {state.errors.map((err, index) => (
              <li key={index}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <label htmlFor="nafdac-bulk-file" className="text-sm font-medium">
          Choose CSV, JSON, or NAFDAC export file (optional)
        </label>
        <input
          id="nafdac-bulk-file"
          name="file"
          type="file"
          accept=".csv,.json,.txt,text/csv,application/json,text/plain"
          className="mt-1.5 block w-full text-sm text-muted-foreground file:mr-3 file:min-h-10 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground"
        />
      </div>

      <div>
        <label htmlFor="nafdac-bulk-payload" className="text-sm font-medium">
          Or paste CSV / JSON rows
        </label>
        <textarea
          id="nafdac-bulk-payload"
          name="payload"
          rows={5}
          value={payload}
          onChange={(event) => setPayload(event.target.value)}
          placeholder={CSV_TEMPLATE}
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 w-full rounded-md border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60 sm:w-auto"
        >
          {isPending ? 'Importing...' : 'Import entries'}
        </button>
      </div>
    </form>
  )
}
