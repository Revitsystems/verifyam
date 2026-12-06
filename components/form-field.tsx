import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive'

type FormFieldProps = {
  id: string
  label: string
  optional?: boolean
  hint?: string
  error?: string
  children: (describedBy: string | undefined, invalid: boolean) => ReactNode
  className?: string
}

export function FormField({ id, label, optional, hint, error, children, className }: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      {children(describedBy, Boolean(error))}
      {hint && (
        <p id={hintId} className="text-sm leading-relaxed text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
      <label htmlFor="website">Leave this field empty</label>
      <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  )
}

export function SubmissionConfirmation({
  title,
  reference,
  children,
}: {
  title: string
  reference: string
  children: ReactNode
}) {
  return (
    <div role="status" className="flex flex-col gap-4 rounded-xl border border-success/40 bg-card p-6">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Your reference number</p>
        <p className="font-mono text-2xl font-semibold tracking-wider">{reference}</p>
      </div>
      <div className="flex flex-col gap-3 leading-relaxed text-muted-foreground">{children}</div>
    </div>
  )
}
