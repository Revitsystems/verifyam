export function ProductQrCard({
  productName,
  qrDataUrl,
  code,
  verificationUrl,
}: {
  productName: string
  qrDataUrl: string
  code: string
  verificationUrl: string
}) {
  return (
    <section aria-labelledby="qr-heading" className="flex flex-col items-center gap-4 rounded-md border border-border p-6">
      <h2 id="qr-heading" className="text-lg font-medium">
        Product label
      </h2>
      {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL, not a static asset */}
      <img src={qrDataUrl} width={240} height={240} alt={`QR code for ${productName}`} className="rounded-md bg-white p-2" />
      <p className="max-w-60 text-center text-xs text-muted-foreground">
        Print this QR code on the label. Scanning it opens the Verifyam check for this product.
      </p>
      <p className="max-w-60 break-all text-center text-xs text-muted-foreground">{verificationUrl}</p>
      <a
        href={qrDataUrl}
        download={`verification-${code}.png`}
        className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
      >
        Download QR image
      </a>
    </section>
  )
}
