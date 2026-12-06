export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-4 py-4" aria-busy="true" aria-live="polite">
      <div className="h-7 w-48 animate-pulse rounded bg-muted" />
      <div className="h-32 w-full animate-pulse rounded-lg border border-border bg-muted/40" />
    </div>
  )
}
