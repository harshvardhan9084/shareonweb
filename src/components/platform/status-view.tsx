'use client'

// /status — an honest, client-side check of what this deployment is running.
// The only live signal available without a monitoring backend is
// /api/relay-config (same-origin, relative URL), so the page fetches it with
// no-store, times the round-trip with performance.now(), and reports exactly
// what the endpoint returns: the relay URL (host only) or the honest fallback
// note. No uptime percentages, no incident history — none of that is
// measured, so none of it is shown. Semantics mirror the comments in
// src/app/api/relay-config/route.ts.

import { useCallback, useEffect, useState } from 'react'
import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { Button } from '@/components/ui/button'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { CircleAlert, Loader2, MonitorCheck, RefreshCw, Wifi } from 'lucide-react'

// Shape of the /api/relay-config response (see that route's comments).
interface RelayConfig {
  relayUrl: string | null
  storeKind?: 'relay' | 'prisma' | 'memory'
}

type Check =
  | { phase: 'loading' }
  | { phase: 'ok'; ms: number; config: RelayConfig }
  | { phase: 'error' }

function relayHost(relayUrl: string): string | null {
  try {
    return new URL(relayUrl).host
  } catch {
    return null
  }
}

export function StatusView() {
  const navigate = usePlatform((s) => s.navigate)
  const [check, setCheck] = useState<Check>({ phase: 'loading' })

  const runCheck = useCallback(async () => {
    setCheck({ phase: 'loading' })
    const started = performance.now()
    try {
      // Same-origin, relative URL only — this page checks from YOUR browser.
      const res = await fetch('/api/relay-config', { cache: 'no-store' })
      if (!res.ok) throw new Error(`config endpoint returned ${res.status}`)
      const config = (await res.json()) as RelayConfig
      setCheck({ phase: 'ok', ms: Math.round(performance.now() - started), config })
    } catch {
      setCheck({ phase: 'error' })
    }
  }, [])

  useEffect(() => {
    void runCheck()
  }, [runCheck])

  const relayRow = (() => {
    if (check.phase !== 'ok') return null
    if (check.config.relayUrl) {
      const host = relayHost(check.config.relayUrl)
      return (
        <li className="flex items-start gap-3 px-4 py-3.5">
          <span
            className="mt-1.5 size-2 shrink-0 rounded-full bg-positive sow-dot-live"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium">Session relay — reachable</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Live sessions register on the hosted relay at{' '}
              <span className="font-mono text-xs">{host ?? 'the configured origin'}</span>. Room
              state lives only for the session’s life, at most 24 hours.
            </p>
          </div>
        </li>
      )
    }
    return (
      <li className="flex items-start gap-3 px-4 py-3.5">
        <span
          className="mt-1.5 size-2 shrink-0 rounded-full bg-warning"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-sm font-medium">Session relay — not configured</p>
          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
            This deployment runs the fallback registry — live sessions may not
            register. The app itself still works; instant tools are unaffected.
          </p>
        </div>
      </li>
    )
  })()

  return (
    <ContentShell
      related={SITE_RELATED["status"]}
      eyebrow="Status"
      title="What your browser can verify right now"
      description="There is no uptime monitor to page — so instead of pretending, this page runs a real check from your browser: it asks the same-origin config endpoint what relay this deployment is using, and times the round-trip."
    >
      <div className="space-y-4">
        <ProseH2>Live check</ProseH2>
        <div className="overflow-hidden rounded-xl border bg-card">
          <ul className="divide-y">
            <li className="flex items-start gap-3 px-4 py-3.5">
              <span
                className="mt-1.5 size-2 shrink-0 rounded-full bg-positive"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium">Instant tools — always work on your device</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                  They run in your browser and have nothing on a server to go down.
                </p>
              </div>
            </li>
            {relayRow ?? (
              <li className="flex items-center gap-3 px-4 py-3.5 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
                Checking the relay configuration…
              </li>
            )}
          </ul>
        </div>

        <div aria-live="polite" className="flex flex-wrap items-center gap-3">
          {check.phase === 'ok' && (
            <p className="text-sm text-muted-foreground">
              Config endpoint answered in {check.ms} ms from your browser.
            </p>
          )}
          {check.phase === 'error' && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden="true" />
              Could not reach the config endpoint from your browser — the site may
              be offline, or something between you and it blocked the request.
            </p>
          )}
          <Button
            variant="outline"
            className="bg-transparent"
            onClick={() => void runCheck()}
            disabled={check.phase === 'loading'}
          >
            {check.phase === 'loading' ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="size-4" aria-hidden="true" />
            )}
            Check again
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2>How to read this</ProseH2>
        <ProseP>
          A reachable relay means new live sessions will register and pairs can
          find each other. The fallback registry note does not mean the site is
          broken: almost all instant tools never touch a server (the tool page
          names any exception), and existing sessions that
          are already connected keep working. The milliseconds shown are the rough
          round-trip of the config request itself — a connectivity probe, not a
          benchmark.
        </ProseP>
        <ProseUL
          items={[
            <>
              <MonitorCheck className="mr-1 inline size-3.5 shrink-0 align-[-2px]" aria-hidden="true" />
              Instant tools: no server involvement for the overwhelming majority
              (each tool’s page names any exception), so “always on” is the
              architecture, not a promise with a footnote.
            </>,
            <>
              <Wifi className="mr-1 inline size-3.5 shrink-0 align-[-2px]" aria-hidden="true" />
              Session relay: one HTTP request, answered with the deployment’s
              actual configuration — the same one the app uses to join rooms.
            </>,
          ]}
        />
      </div>

      <ProseMeta>
        Uptime history is not tracked yet — no percentages here because none are
        measured. Sessions already in progress are unaffected by a later
        configuration change; the{' '}
        <a
          {...spaAnchorProps('/security', () => navigate({ name: 'security' }))}
          className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          security page
        </a>{' '}
        explains what the relay keeps.
      </ProseMeta>
    </ContentShell>
  )
}
