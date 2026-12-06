'use client'

import dynamic from 'next/dynamic'
import { useRef } from 'react'

const QrScanner = dynamic(() => import('@yudiel/react-qr-scanner').then((mod) => mod.Scanner), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-muted-foreground">Starting camera...</p>,
})

type VerificationScannerProps = {
  onDetected: (payload: string) => void
  onError: () => void
}

export function VerificationScanner({ onDetected, onError }: VerificationScannerProps) {
  const hasDetectedRef = useRef(false)

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <QrScanner
        formats={['qr_code']}
        constraints={{ facingMode: 'environment' }}
        onScan={(codes) => {
          const payload = codes[0]?.rawValue
          if (!payload || hasDetectedRef.current) return
          hasDetectedRef.current = true
          onDetected(payload)
        }}
        onError={() => onError()}
      />
    </div>
  )
}
