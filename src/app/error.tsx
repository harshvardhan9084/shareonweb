'use client'

// The route error boundary: catches any unexpected throw inside the page
// tree and offers two real ways out instead of a dead screen. The copy is
// honest — say what happened, promise only what is true (local saved data is
// untouched), never blame the person. Doctrine: DESIGN.md.

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { CircleAlert } from 'lucide-react'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center sm:py-32">
      <div className="flex size-16 items-center justify-center rounded-2xl border bg-card">
        <CircleAlert className="size-7 text-muted-foreground" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-display text-xl font-semibold tracking-[-0.01em]">
        Something broke on this page
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The tool hit an unexpected error. Your saved data on this device is untouched.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button onClick={reset}>Try again</Button>
        {/* A plain anchor on purpose: a full load is the one way out that
            works even when the error came from the SPA shell itself. */}
        <Button variant="outline" className="bg-transparent" asChild>
          <a href="/">Go to all tools</a>
        </Button>
      </div>
    </div>
  )
}
