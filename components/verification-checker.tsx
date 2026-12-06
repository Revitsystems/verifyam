'use client'

import { ScanLine } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { VerificationResultPanel } from '@/components/verification-result-panel'
import { VerificationScanner } from '@/components/verification-scanner'
import {
  extractCodeFromPayload,
  MIN_CODE_LENGTH,
  normalizeCode,
  type VerificationOutcome,
} from '@/lib/verification-shared'

const FALLBACK_ERROR = 'We could not check this code. Please try again.'

type CheckState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'done'; outcome: VerificationOutcome }
  | { status: 'error'; message: string }

async function requestVerification(code: string): Promise<VerificationOutcome> {
  const response = await fetch('/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
  const body = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(typeof body?.error === 'string' ? body.error : FALLBACK_ERROR)
  }
  return body as VerificationOutcome
}

export function VerificationChecker({ initialCode = '' }: { initialCode?: string }) {
  const [code, setCode] = useState('')
  const [state, setState] = useState<CheckState>({ status: 'idle' })
  const [isScanning, setIsScanning] = useState(false)
  const [cameraMessage, setCameraMessage] = useState<string | null>(null)
  const initialCheckStarted = useRef(false)

  useEffect(() => {
    if (initialCheckStarted.current) return

    // New QR labels carry the code in a URL fragment, which is not sent to the
    // web server or included in Referer headers. Keep accepting query params
    // from previously generated Phase 1 labels.
    const url = new URL(window.location.href)
    const fragmentCode = new URLSearchParams(url.hash.slice(1)).get('code') ?? ''
    const queryCode = url.searchParams.get('code')?.slice(0, 64) ?? ''
    const codeFromUrl = initialCode || fragmentCode || queryCode
    if (!codeFromUrl) return

    initialCheckStarted.current = true
    window.history.replaceState(null, '', url.pathname)
    void runCheck(codeFromUrl)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode])

  const isChecking = state.status === 'checking'

  async function runCheck(rawCode: string) {
    const normalized = normalizeCode(rawCode)
    setCode(normalized)

    if (normalized.length < MIN_CODE_LENGTH) {
      setState({
        status: 'error',
        message: 'Enter a product verification code or NAFDAC Reg. No. (at least 4 characters).',
      })
      return
    }

    setState({ status: 'checking' })
    try {
      const outcome = await requestVerification(normalized)
      setState({ status: 'done', outcome })
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : FALLBACK_ERROR,
      })
    }
  }

  function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void runCheck(code)
  }

  function handleScanDetected(payload: string) {
    setIsScanning(false)
    void runCheck(extractCodeFromPayload(payload))
  }

  function handleCameraError() {
    setIsScanning(false)
    setCameraMessage('The camera is not available. Type the code below instead.')
  }

  function startScanning() {
    setCameraMessage(null)
    setIsScanning(true)
  }

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="scan-heading" className="flex flex-col gap-3">
        <h2 id="scan-heading" className="sr-only">
          Scan a QR code
        </h2>
        {isScanning ? (
          <>
            <VerificationScanner onDetected={handleScanDetected} onError={handleCameraError} />
            <Button variant="outline" className="h-11" onClick={() => setIsScanning(false)}>
              Cancel scan
            </Button>
          </>
        ) : (
          <Button className="h-11 w-full" onClick={startScanning}>
            <ScanLine />
            Scan QR code
          </Button>
        )}
        {cameraMessage && (
          <p role="alert" className="text-sm text-muted-foreground">
            {cameraMessage}
          </p>
        )}
      </section>

      <section aria-labelledby="manual-heading" className="flex flex-col gap-3">
        <h2 id="manual-heading" className="text-base font-semibold">
          Enter a code or NAFDAC number
        </h2>
        <form onSubmit={handleManualSubmit} className="flex flex-col gap-3">
          <label htmlFor="verification-code" className="text-sm font-medium">
            Verification code or NAFDAC Reg. No.
          </label>
          <input
            id="verification-code"
            name="code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="AB12-CD34-EF56 or 04-3275"
            aria-describedby="verification-code-hint"
            className="h-11 w-full rounded-lg border border-input bg-background px-3 font-mono text-base tracking-wider text-foreground uppercase outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <p id="verification-code-hint" className="text-sm text-muted-foreground">
            Type the code beneath the QR label, or a NAFDAC number such as 04-3275 or A4-3489.
          </p>
          <Button type="submit" variant="outline" className="h-11" disabled={isChecking}>
            {isChecking ? 'Checking...' : 'Check product'}
          </Button>
        </form>
      </section>

      <div aria-live="polite" className="flex flex-col">
        {state.status === 'done' && <VerificationResultPanel outcome={state.outcome} />}
        {state.status === 'error' && (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
            {state.message}
          </p>
        )}
      </div>
    </div>
  )
}
