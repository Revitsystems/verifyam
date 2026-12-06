'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { submitContactMessage, type FormResult } from '@/app/support-actions'
import { FormField, Honeypot, inputClass, SubmissionConfirmation } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import { SUPPORT_TOPICS, type SupportTopic } from '@/lib/site'

const initialState: FormResult = { status: 'idle', message: null, reference: null, fieldErrors: {} }

export function ContactForm({ defaultTopic }: { defaultTopic?: SupportTopic }) {
  const [state, formAction, pending] = useActionState(submitContactMessage, initialState)
  const [topic, setTopic] = useState<string>(defaultTopic ?? '')
  const errors = state.fieldErrors

  useEffect(() => {
    if (defaultTopic) return
    const param = new URLSearchParams(window.location.search).get('topic')
    if (param && SUPPORT_TOPICS.some((item) => item.value === param)) {
      setTopic(param)
    }
  }, [defaultTopic])

  if (state.status === 'success' && state.reference) {
    return (
      <SubmissionConfirmation title="Message received" reference={state.reference}>
        <p>
          Thank you. Your message has been recorded. Please quote this reference if you contact us
          again about the same issue.
        </p>
        <p>
          If this is about an urgent safety concern, do not wait for a reply. Stop using the product and
          contact a medical professional or the relevant authority.
        </p>
      </SubmissionConfirmation>
    )
  }

  return (
    <form action={formAction} noValidate className="relative flex flex-col gap-5">
      <Honeypot />
      <div className="grid gap-5 md:grid-cols-2">
        <FormField id="name" label="Your name" optional error={errors.name}>
          {(describedBy, invalid) => (
            <input
              id="name"
              name="name"
              autoComplete="name"
              maxLength={120}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={`${inputClass} h-11`}
            />
          )}
        </FormField>
        <FormField id="email" label="Email address" hint="We only use this to reply to you." error={errors.email}>
          {(describedBy, invalid) => (
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={`${inputClass} h-11`}
            />
          )}
        </FormField>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <FormField id="topic" label="Topic" error={errors.topic}>
          {(describedBy, invalid) => (
            <select
              id="topic"
              name="topic"
              required
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={`${inputClass} h-11`}
            >
              <option value="" disabled>
                Choose a topic
              </option>
              {SUPPORT_TOPICS.map((topic) => (
                <option key={topic.value} value={topic.value}>
                  {topic.label}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormField
          id="productCode"
          label="Product code or reference"
          optional
          hint="The code beneath the QR on the label, or a reference we gave you."
          error={errors.productCode}
        >
          {(describedBy, invalid) => (
            <input
              id="productCode"
              name="productCode"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={64}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={`${inputClass} h-11 font-mono uppercase`}
            />
          )}
        </FormField>
      </div>

      <FormField id="message" label="Message" error={errors.message}>
        {(describedBy, invalid) => (
          <textarea
            id="message"
            name="message"
            required
            rows={6}
            maxLength={4000}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={`${inputClass} py-3 leading-relaxed`}
          />
        )}
      </FormField>

      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-3">
          <input
            id="consent"
            name="consent"
            type="checkbox"
            required
            aria-describedby={errors.consent ? 'consent-error' : undefined}
            aria-invalid={errors.consent ? true : undefined}
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <label htmlFor="consent" className="text-sm leading-relaxed text-foreground">
            I understand Verifyam will store this message to respond to me, as described in the{' '}
            <Link href="/privacy" className="font-medium text-primary underline underline-offset-4">
              Privacy Notice
            </Link>
            .
          </label>
        </div>
        {errors.consent && (
          <p id="consent-error" className="text-sm font-medium text-destructive">
            {errors.consent}
          </p>
        )}
      </div>

      {state.status === 'error' && state.message && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
          {state.message}
        </p>
      )}

      <Button type="submit" disabled={pending} className="h-12 w-full text-base md:w-auto md:self-start md:px-8">
        {pending ? 'Sending...' : 'Send message'}
      </Button>
    </form>
  )
}
