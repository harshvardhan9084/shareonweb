import Link from 'next/link'
import { SITE_NAME } from '@/lib/site'

// The branded 404: no dead end without doors. Server-rendered so even the
// not-found response carries the product's voice.

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-24 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.01em]">
        That page does not exist
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        The address is wrong, the page moved, or it never existed. The catalog —
        all the tools — is one click away.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5 text-sm">
        <Link
          href="/"
          className="rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Discover the tools
        </Link>
        <Link
          href="/help"
          className="rounded-lg border px-4 py-2.5 font-medium text-foreground transition-colors hover:bg-accent"
        >
          Help Center
        </Link>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">{SITE_NAME} — instant tools, no accounts.</p>
    </div>
  )
}
