'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { createProductAction } from '@/app/admin/actions'
import type { ProductField, ProductFormState } from '@/lib/admin/product-input'

type FieldConfig = {
  name: ProductField
  label: string
  hint?: string
  required?: boolean
  multiline?: boolean
  inputMode?: 'numeric' | 'text'
}

const FIELDS: FieldConfig[] = [
  {
    name: 'gtin',
    label: 'GTIN (barcode number)',
    hint: '8, 12, 13 or 14 digits printed under the barcode.',
    required: true,
    inputMode: 'numeric',
  },
  {
    name: 'serialNumber',
    label: 'Serial number',
    hint: 'Unique to this item. Letters, numbers and hyphens.',
    required: true,
  },
  {
    name: 'nafdacNumber',
    label: 'NAFDAC Reg. No. (NRN)',
    hint: 'Optional. Example: 04-3275 or A4-3489.',
  },
  {
    name: 'name',
    label: 'Product name',
    hint: 'Leave blank to auto-fill from the NAFDAC registry or GTIN catalogue.',
  },
  { name: 'sku', label: 'SKU', required: true },
  { name: 'batchNumber', label: 'Batch number', required: true },
  { name: 'manufacturer', label: 'Manufacturer', required: true },
  { name: 'description', label: 'Description', multiline: true },
]

const INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm'

function FormField({
  config,
  error,
  defaultValue,
}: {
  config: FieldConfig
  error?: string
  defaultValue?: string
}) {
  const inputId = `product-${config.name}`
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`
  const describedBy = [config.hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined
  const sharedProps = {
    id: inputId,
    name: config.name,
    required: config.required,
    defaultValue,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    className: INPUT_CLASS,
  }

  return (
    <div className={config.multiline ? 'flex flex-col md:col-span-2' : 'flex flex-col'}>
      <label htmlFor={inputId} className="text-sm font-medium">
        {config.label}
        {config.required ? ' *' : ''}
      </label>
      {config.multiline ? (
        <textarea rows={4} {...sharedProps} />
      ) : (
        <input type="text" inputMode={config.inputMode} {...sharedProps} />
      )}
      {config.hint && (
        <p id={hintId} className="mt-1 text-xs text-muted-foreground">
          {config.hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-11 w-full rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60 sm:w-auto"
    >
      {pending ? 'Registering...' : 'Register product'}
    </button>
  )
}

const initialState: ProductFormState = {}

export function ProductRegistrationForm() {
  const [state, formAction] = useActionState(createProductAction, initialState)

  return (
    <form action={formAction} className="grid gap-5 md:grid-cols-2" noValidate>
      {state.message && (
        <p role="alert" className="rounded-md border border-destructive px-4 py-3 text-sm text-destructive md:col-span-2">
          {state.message}
        </p>
      )}
      {FIELDS.map((config) => (
        <FormField
          key={config.name}
          config={config}
          error={state.fieldErrors?.[config.name]}
          defaultValue={state.values?.[config.name]}
        />
      ))}
      <div className="flex justify-end md:col-span-2">
        <SubmitButton />
      </div>
    </form>
  )
}
