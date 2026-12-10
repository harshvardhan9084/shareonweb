'use client'

// /status — an honest, client-side check of what this deployment is running.
// Two live signals, both from your browser, without a monitoring backend:
// 1. /api/relay-config (same-origin, relative URL) — fetched with no-store and
//    timed with performance.now(); it names the relay this deployment uses
//    (host only) or the honest fallback note. Semantics mirror the comments
//    in src/app/api/relay-config/route.ts.
// 2. The relay's own /health endpoint — when a relay is named, the page probes
//    it directly, the same host a join would hit (see warmRelay() in
//    src/lib/relay-endpoint.ts for the URL shape). The relay answers /health
//    WITHOUT CORS headers, so the response body and status are opaque
//    cross-origin; the probe uses mode:'no-cors' and reads only what is true:
//    the relay answered, or it did not. Each row is labeled by exactly what it
//    verified. No uptime percentages, no incident history — none of that is
//    measured, so none of it is shown.

import { useCallback, useEffect, useRef, useState } from 'react'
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

// The second step, after the config endpoint names a relay: probe that relay's
// /health directly. mode:'no-cors' because the relay sends no CORS headers on
// /health (only the webhook route does) — a default-mode fetch would reject on
// a perfectly healthy relay. The trade is deliberate: the browser cannot read
// the status code, but it CAN tell "the host answered" from "no answer in 15s",
// and the row says only that.
type RelayProbe =
  | { state: 'idle' }
  | { state: 'probing' }
  | { state: 'answered' }
  | { state: 'no-answer' }

const RELAY_PROBE_TIMEOUT_MS = 15_000

async function probeRelayHealth(relayUrl: string): Promise<'answered' | 'no-answer'> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), RELAY_PROBE_TIMEOUT_MS)
  try {
    await fetch(`${relayUrl}/health`, {
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller.signal,
    })
    return 'answered'
  } catch {
    return 'no-answer'
  } finally {
    clearTimeout(timer)
  }
}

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
  const [probe, setProbe] = useState<RelayProbe>({ state: 'idle' })
  // Guards against a stale probe overwriting the result of a newer one when
  // the Check again button is pressed mid-probe.
  const probeSeq = useRef(0)

  const runCheck = useCallback(async () => {
    setCheck({ phase: 'loading' })
    setProbe({ state: 'idle' })
    const started = performance.now()
    try {
      // Same-origin, relative URL only — this page checks from YOUR browser.
      const res = await fetch('/api/relay-config', { cache: 'no-store' })
      if (!res.ok) throw new Error(`config endpoint returned ${res.status}`)
      const config = (await res.json()) as RelayConfig
      setCheck({ phase: 'ok', ms: Math.round(performance.now() - started), config })
      if (config.relayUrl) {
        // The config endpoint's word is not verification — probe the relay.
        const seq = ++probeSeq.current
        setProbe({ state: 'probing' })
        const result = await probeRelayHealth(config.relayUrl)
        if (seq === probeSeq.current) setProbe({ state: result })
      }
    } catch {
      setCheck({ phase: 'error' })
    }
  }, [])

  useEffect(() => {
    void runCheck()
  }, [runCheck])

  const relayRow = (() => {
    if (check.phase !== 'ok') return null
    if (!check.config.relayUrl) {
      return (
        <li className="flex items-start gap-3 px-4 py-3.5">
          <span
            className="mt-1.5 size-2 shrink-0 rounded-full bg-warning"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium">Relay — not configured</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              This deployment runs the fallback registry — live sessions may not
              register. The app itself still works; instant tools are unaffected.
            </p>
          </div>
        </li>
      )
    }
    const host = relayHost(check.config.relayUrl)
    if (probe.state === 'probing') {
      return (
        <li className="flex items-start gap-3 px-4 py-3.5">
          <span
            className="mt-1.5 size-2 shrink-0 rounded-full bg-muted-foreground/40"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium">Relay — checking…</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Probing the relay’s own /health endpoint at{' '}
              <span className="font-mono text-xs">{host ?? 'the configured origin'}</span> (up to
              15 seconds).
            </p>
          </div>
        </li>
      )
    }
    if (probe.state === 'answered') {
      return (
        <li className="flex items-start gap-3 px-4 py-3.5">
          <span
            className="mt-1.5 size-2 shrink-0 rounded-full bg-positive sow-dot-live"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium">Relay — reachable</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Verified for real: your browser probed the relay’s own /health endpoint at{' '}
              <span className="font-mono text-xs">{host ?? 'the configured origin'}</span> and the
              relay answered. Cross-origin answers are opaque to a page, so this checks that the
              relay is up — not every room feature. Room state lives only for the session’s life,
              at most 24 hours.
            </p>
          </div>
        </li>
      )
    }
    return (
      <li className="flex items-start gap-3 px-4 py-3.5">
        <span
          className="mt-1.5 size-2 shrink-0 rounded-full bg-destructive"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-sm font-medium">Relay — unreachable</p>
          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
            The relay at <span className="font-mono text-xs">{host ?? 'the configured origin'}</span>{' '}
            did not answer a /health request from this browser within 15 seconds, so new sessions
            may not register right now. Sessions already connected keep working, and a hosted
            relay nobody has touched recently may simply be waking up — check again in a minute.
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
      description="There is no uptime monitor to page — so instead of pretending, this page runs real checks from your browser: it asks the same-origin config endpoint what relay this deployment uses, then probes that relay's own /health endpoint and labels each row by what actually answered."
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
                <p className="text-sm font-medium">Instant tools — run on your device</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                  They compute in your browser; the handful with a network step (the AI
                  gateway tools, the link previewer, background removal’s model fetch, the
                  speed test) are named on their own pages.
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
              {probe.state === 'answered' && ' The relay answered the health probe.'}
              {probe.state === 'no-answer' && ' The relay did not answer the health probe.'}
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
          benchmark. The relay row is verified against the relay itself: the page
          probes its /health endpoint the way a join would, from your browser.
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
              Session relay: two requests — the config endpoint names the relay, then the
              page probes that relay’s own /health endpoint directly from your browser and
              labels the row by what answered (the relay sends no CORS headers on /health, so
              the probe reads reachability, not the response body).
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
