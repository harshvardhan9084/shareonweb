'use client'

// The route error boundary: catches any unexpected throw inside the page
// tree and offers two real ways out instead of a dead screen. The copy is
// honest — say what happened, promise only what is true (local saved data is
// untouched), never blame the person. Doctrine: DESIGN.md.

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Footer } from '@/components/platform/footer'
import { CircleAlert } from 'lucide-react'

// A failed lazy chunk (deploy landing mid-session, an HMR hiccup) cannot be
// fixed by re-mounting: "Try again" would re-fetch the same broken chunk
// forever. One automatic reload is the real fix; a per-path sessionStorage
// flag set BEFORE the reload keeps that from becoming a reload loop.
const CHUNK_ERROR_RE =
  /ChunkLoadError|Failed to load chunk|Loading chunk|dynamically imported module|error loading chunk/i

function chunkReloadKey(): string | null {
  if (typeof window === 'undefined') return null
  return `sow.chunkReload.${window.location.pathname}`
}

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

  useEffect(() => {
    const key = chunkReloadKey()
    if (!key) return
    let alreadyReloaded = false
    try {
      alreadyReloaded = window.sessionStorage.getItem(key) === '1'
    } catch {
      // Storage refused (private-mode edge) — treat as first occurrence.
      alreadyReloaded = false
    }
    if (alreadyReloaded) {
      // The automatic reload already ran once and did not fix it — show the
      // boundary UI, and clear the flag so the next genuine hiccup earns a
      // fresh automatic reload instead of being stuck behind this one.
      try {
        window.sessionStorage.removeItem(key)
      } catch {
        // Same storage restriction — clearing is best-effort.
      }
      return
    }
    if (!CHUNK_ERROR_RE.test(error.message)) return
    let flagged = false
    try {
      window.sessionStorage.setItem(key, '1')
      flagged = true
    } catch {
      // Without the flag there is no loop guard, so no automatic reload —
      // the buttons below (and the full "Go to all tools" load) still work.
    }
    if (flagged) window.location.reload()
  }, [error])

  return (
    // The boundary replaces the whole page — the shell (header, footer) is
    // gone with it, so the footer is mounted here: an error page should not
    // amputate the site's way out.
    <div className="flex min-h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:py-24">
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
      <Footer />
    </div>
  )
}
