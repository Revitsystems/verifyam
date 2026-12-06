'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { submitProductReport, type FormResult } from '@/app/support-actions'
import { FormField, Honeypot, inputClass, SubmissionConfirmation } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import { REPORT_ISSUE_TYPES } from '@/lib/site'

const initialState: FormResult = { status: 'idle', message: null, reference: null, fieldErrors: {} }

export function ReportForm({ defaultCode }: { defaultCode?: string }) {
  const [state, formAction, pending] = useActionState(submitProductReport, initialState)
  const [productCode, setProductCode] = useState(defaultCode ?? '')
  const errors = state.fieldErrors
  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    if (defaultCode) return
    const url = new URL(window.location.href)
    const fragmentCode = new URLSearchParams(url.hash.slice(1)).get('code') ?? ''
    const queryCode = url.searchParams.get('code') ?? ''
    const resolved = fragmentCode || queryCode
    if (!resolved) return
    setProductCode(resolved.slice(0, 64))
    window.history.replaceState(null, '', url.pathname)
  }, [defaultCode])

  if (state.status === 'success' && state.reference) {
    return (
      <SubmissionConfirmation title="Report received" reference={state.reference}>
        <p>
          Thank you for telling us. Your report has been recorded and will be reviewed. Reports help us
          spot copied codes and alert the manufacturer.
        </p>
        <p>
          We cannot promise a particular outcome. If you or someone else has been harmed, contact a
          medical professional and the relevant authority straight away.
        </p>
        <Link href="/" className="font-medium text-primary underline underline-offset-4">
          Check another product
        </Link>
      </SubmissionConfirmation>
    )
  }

  return (
    <form action={formAction} noValidate className="relative flex flex-col gap-8">
      <Honeypot />

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-1 text-lg font-semibold">About the product</legend>
        <FormField
          id="productCode"
          label="Product code"
          optional
          hint="Printed beneath the QR code on the label. Leave blank if there is no code."
          error={errors.productCode}
        >
          {(describedBy, invalid) => (
            <input
              id="productCode"
              name="productCode"
              value={productCode}
              onChange={(event) => setProductCode(event.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={64}
              placeholder="AB12-CD34-EF56"
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={`${inputClass} h-11 font-mono uppercase placeholder:normal-case`}
            />
          )}
        </FormField>

        <FormField id="issueType" label="What made you concerned?" error={errors.issueType}>
          {(describedBy, invalid) => (
            <select
              id="issueType"
              name="issueType"
              required
              defaultValue=""
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={`${inputClass} h-11`}
            >
              <option value="" disabled>
                Choose one
              </option>
              {REPORT_ISSUE_TYPES.map((issue) => (
                <option key={issue.value} value={issue.value}>
                  {issue.label}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="description"
          label="What did you notice?"
          hint="Describe the packaging, label, product or result you saw."
          error={errors.description}
        >
          {(describedBy, invalid) => (
            <textarea
              id="description"
              name="description"
              required
              rows={5}
              maxLength={4000}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={`${inputClass} py-3 leading-relaxed`}
            />
          )}
        </FormField>

        <div className="grid gap-5 md:grid-cols-2">
          <FormField
            id="purchaseLocation"
            label="Where did you buy it?"
            optional
            hint="Shop name, market, website or town."
            error={errors.purchaseLocation}
          >
            {(describedBy, invalid) => (
              <input
                id="purchaseLocation"
                name="purchaseLocation"
                maxLength={200}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                className={`${inputClass} h-11`}
              />
            )}
          </FormField>
          <FormField id="purchaseDate" label="When did you buy it?" optional error={errors.purchaseDate}>
            {(describedBy, invalid) => (
              <input
                id="purchaseDate"
                name="purchaseDate"
                type="date"
                max={today}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                className={`${inputClass} h-11`}
              />
            )}
          </FormField>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-1 text-lg font-semibold">How we can reach you</legend>
        <p className="-mt-2 text-sm leading-relaxed text-muted-foreground">
          Optional. Leave these blank to report anonymously. If you share them, we only use them to ask
          follow-up questions about this report.
        </p>
        <div className="grid gap-5 md:grid-cols-3">
          <FormField id="contactName" label="Name" optional error={errors.contactName}>
            {(describedBy, invalid) => (
              <input
                id="contactName"
                name="contactName"
                autoComplete="name"
                maxLength={120}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                className={`${inputClass} h-11`}
              />
            )}
          </FormField>
          <FormField id="contactEmail" label="Email" optional error={errors.contactEmail}>
            {(describedBy, invalid) => (
              <input
                id="contactEmail"
                name="contactEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                className={`${inputClass} h-11`}
              />
            )}
          </FormField>
          <FormField id="contactPhone" label="Phone" optional error={errors.contactPhone}>
            {(describedBy, invalid) => (
              <input
                id="contactPhone"
                name="contactPhone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                className={`${inputClass} h-11`}
              />
            )}
          </FormField>
        </div>
      </fieldset>

      <p className="text-sm leading-relaxed text-muted-foreground">
        Your report is stored by Verifyam and may be shared with the product&apos;s manufacturer to help
        investigate. We do not share your contact details with the manufacturer without asking you. See
        the{' '}
        <Link href="/privacy" className="font-medium text-primary underline underline-offset-4">
          Privacy Notice
        </Link>
        .
      </p>

      {state.status === 'error' && state.message && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
          {state.message}
        </p>
      )}

      <Button type="submit" disabled={pending} className="h-12 w-full text-base md:w-auto md:self-start md:px-8">
        {pending ? 'Sending report...' : 'Send report'}
      </Button>
    </form>
  )
}
