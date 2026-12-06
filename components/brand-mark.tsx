export function BrandMark({ className = 'size-7' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-md bg-primary font-mono text-sm font-bold text-primary-foreground ${className}`}
    >
      V
    </span>
  )
}
