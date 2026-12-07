// Route-level loading fallback. The shell does its own view switching, so
// this rarely shows — cheap insurance for a slow first navigation.

export default function Loading() {
  return (
    <div
      className="flex min-h-[50vh] items-center justify-center px-4"
      aria-busy="true"
      aria-live="polite"
    >
      <p className="text-sm text-muted-foreground">Loading…</p>
    </div>
  )
}
