'use client'

// The last-resort boundary: when the root layout itself throws there is no
// shell and no stylesheet to lean on, so this renders its own minimal
// <html>/<body>. The palette rides in a <style> head block (a token rule, not
// scattered literals) so the page stays branded even when the CSS bundle
// fails. Keep it this small — it has to survive anything. `reset` may not
// recover a broken root, but it is kept because a retry is still the first
// thing to try.

import { useEffect } from 'react'


// Same chunk-load escape hatch the route boundary uses: a broken lazy chunk
// is fixed by one reload, not by re-mounting. The sessionStorage flag (per
// path) keeps the automatic reload from looping.
const CHUNK_ERROR_RE =
  /ChunkLoadError|Failed to load chunk|Loading chunk|dynamically imported module|error loading chunk/i

export default function GlobalError({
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
    if (typeof window === 'undefined') return
    const key = `sow.chunkReload.${window.location.pathname}`
    let alreadyReloaded = false
    try {
      alreadyReloaded = window.sessionStorage.getItem(key) === '1'
    } catch {
      alreadyReloaded = false
    }
    if (alreadyReloaded) {
      try {
        window.sessionStorage.removeItem(key)
      } catch {
        // Best-effort; the boundary UI below still renders.
      }
      return
    }
    if (!CHUNK_ERROR_RE.test(error.message)) return
    let flagged = false
    try {
      window.sessionStorage.setItem(key, '1')
      flagged = true
    } catch {
      // No flag, no loop guard, no automatic reload.
    }
    if (flagged) window.location.reload()
  }, [error])

  return (
    <html lang="en">
      <head>
        <style>{`:root{--ge-paper:#fafaf9;--ge-ink:#1c1c19;--ge-muted:#6b6b64;--ge-brand:#00866d;--ge-brand-ink:#ffffff;--ge-line:#d9d9d4}`}</style>
      </head>
      <body
        style={{
          margin: 0,
          background: 'var(--ge-paper)',
          color: 'var(--ge-ink)',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div style={{ maxWidth: '26rem', textAlign: 'center' }}>
            <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>
              Something broke on this page
            </h1>
            <p
              style={{
                margin: '0.5rem 0 0',
                fontSize: '0.875rem',
                lineHeight: 1.6,
                color: 'var(--ge-muted)',
              }}
            >
              The tool hit an unexpected error. Your saved data on this device is untouched.
            </p>
            <div
              style={{
                marginTop: '1.5rem',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '0.625rem',
              }}
            >
              <button
                onClick={reset}
                style={{
                  border: 'none',
                  borderRadius: '0.5rem',
                  background: 'var(--ge-brand)',
                  color: 'var(--ge-brand-ink)',
                  padding: '0.5rem 1rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Try again
              </button>
              <a
                href="/"
                style={{
                  borderRadius: '0.5rem',
                  border: '1px solid var(--ge-line)',
                  padding: '0.5rem 1rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  color: 'var(--ge-ink)',
                }}
              >
                Go to all tools
              </a>
            </div>
          </div>
        </div>
      </body>
    </html>
  )
}
