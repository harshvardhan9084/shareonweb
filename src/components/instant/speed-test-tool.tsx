'use client'

/*
 * Speed Test — a real connection measurement that runs entirely in this tab.
 *
 * Protocol (honest engineering, no fake meters):
 *  - Latency & jitter: 8 tiny requests (0 bytes) to Cloudflare's public
 *    speed endpoint; the first is discarded as TCP/TLS warm-up (it doubles
 *    as the server-label probe), the median is the ping, the mean absolute
 *    difference of consecutive samples is the jitter.
 *  - Download: up to 4 parallel streams pulled with a ReadableStream reader,
 *    bytes accumulated live. Stops at 7 seconds or 48 MB total, whichever
 *    comes first — a speed test is a measurement, not a data-plan drain,
 *    and the moved volumes are printed in the result.
 *  - Upload: rounds of 3 parallel POSTs of a random 3 MB payload, capped at
 *    12 MB / 5 s. The payload carries a text/plain content type on purpose:
 *    a CORS-simple request, so no preflight round-trip skews the timing.
 *  - Bufferbloat: while the download streams run, a probe every 1.2 s times
 *    an unloaded-size request — the loaded-vs-idle latency delta is what
 *    makes video calls stutter on a saturated line.
 *
 * Endpoints: https://speed.cloudflare.com/__down and /__up — public,
 * CORS-open (Access-Control-Allow-Origin: *), operated by Cloudflare. No
 * ShareOnWeb server is involved; nothing is stored anywhere.
 *
 * SSR rules respected: no window/performance/crypto at render time; every
 * measurement lives inside the run handler behind a click.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, ArrowDown, ArrowUp, CircleAlert, Gauge, History, RotateCcw, Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useDraft } from '@/hooks/use-draft'

/* --------------------------------- constants ------------------------------ */

const DOWN_URL = 'https://speed.cloudflare.com/__down?bytes='
const UP_URL = 'https://speed.cloudflare.com/__up'

const PING_COUNT = 8
const DOWN_STREAMS = 4
const DOWN_PER_STREAM = 8_000_000 // 8 MB requested per stream
const DOWN_MAX_BYTES = 48_000_000 // hard transfer cap across all streams
const DOWN_MAX_MS = 7_000
const UP_STREAMS = 3
const UP_PER_POST = 3_000_000 // 3 MB per POST
const UP_MAX_BYTES = 12_000_000
const UP_MAX_MS = 5_000
const LOADED_PROBE_MS = 1_200

/* ---------------------------------- types --------------------------------- */

type Phase = 'idle' | 'latency' | 'download' | 'upload' | 'done'

interface SpeedResult {
  downMbps: number | null
  upMbps: number | null
  idleMs: number | null
  jitterMs: number | null
  loadedMs: number | null
  downBytes: number
  upBytes: number
  server: string | null
  stoppedEarly: boolean
}

const EMPTY_RESULT: SpeedResult = {
  downMbps: null,
  upMbps: null,
  idleMs: null,
  jitterMs: null,
  loadedMs: null,
  downBytes: 0,
  upBytes: 0,
  server: null,
  stoppedEarly: false,
}

/* ---------------------------- local run history ---------------------------- */

// The last five completed runs, kept in this browser only (localStorage, the
// house try/catch pattern). Numbers are stored raw in Mbps and rendered
// through the same unit formatter as the results card, so the persisted
// Mbps/MB/s control re-styles history instantly. Not a SpeedResult on
// purpose: history records the two headline numbers, not the whole protocol.
interface HistoryEntry {
  at: number
  downMbps: number | null
  upMbps: number | null
}

const HISTORY_KEY = 'sow-speed-history-v1'
const HISTORY_MAX = 5

function isHistoryEntry(v: unknown): v is HistoryEntry {
  if (typeof v !== 'object' || v === null) return false
  const r = v as Record<string, unknown>
  return (
    typeof r.at === 'number' && Number.isFinite(r.at) &&
    (typeof r.downMbps === 'number' || r.downMbps === null) &&
    (typeof r.upMbps === 'number' || r.upMbps === null)
  )
}

/* --------------------------------- helpers -------------------------------- */

function median(values: number[]): number {
  if (values.length === 0) return NaN
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function fmtMbps(v: number | null): string {
  if (v == null || !Number.isFinite(v)) return '—'
  if (v >= 1000) return `${(v / 1000).toFixed(2)} Gbps`
  if (v >= 100) return `${v.toFixed(0)} Mbps`
  return `${v.toFixed(1)} Mbps`
}

type SpeedUnit = 'mbps' | 'mBps' | 'both'

/* Megabytes per second — the unit a download dialog speaks. 1 MB/s = 8 Mbps,
   which is precisely the gap between what the internet reports and what
   users recognise. */
function fmtMBs(v: number | null): string {
  if (v == null || !Number.isFinite(v)) return '—'
  const mBs = v / 8
  if (mBs >= 1000) return `${(mBs / 1000).toFixed(2)} GB/s`
  if (mBs >= 100) return `${mBs.toFixed(0)} MB/s`
  return `${mBs.toFixed(1)} MB/s`
}

function fmtSpeed(v: number | null, mode: SpeedUnit): string {
  if (mode === 'mbps') return fmtMbps(v)
  if (mode === 'mBps') return fmtMBs(v)
  return `${fmtMbps(v)} · ${fmtMBs(v)}`
}

/* Fixed-capacity rows always carry a known Mbps figure, so no null case. */
function fmtMBsPlain(v: number): string {
  const mBs = v / 8
  return `${mBs >= 10 ? mBs.toFixed(0) : mBs.toFixed(1)} MB/s`
}

function fmtMs(v: number | null): string {
  if (v == null || !Number.isFinite(v)) return '—'
  return `${Math.round(v)} ms`
}

function fmtMb(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`
}

function fmtDuration(bytes: number, mbps: number | null): string {
  if (!mbps || mbps <= 0 || !Number.isFinite(mbps)) return '—'
  const seconds = (bytes * 8) / (mbps * 1_000_000)
  if (seconds < 90) return `${Math.round(seconds)} s`
  if (seconds < 5400) return `${Math.round(seconds / 60)} min`
  return `${(seconds / 3600).toFixed(1)} h`
}

function makePayload(bytes: number): Blob {
  const buf = new Uint8Array(bytes)
  // 64 KiB slices of crypto random: incompressible, cheap to build.
  for (let off = 0; off < bytes; off += 65536) {
    crypto.getRandomValues(buf.subarray(off, Math.min(off + 65536, bytes)))
  }
  // text/plain keeps this a CORS-simple request — no preflight round trip
  // in front of the timed upload.
  return new Blob([buf], { type: 'text/plain' })
}

/* Capacity rows: what a measured speed can carry. need is in Mbps. */
interface CapacityRow {
  label: string
  need: number
  dir: 'down' | 'up'
  note: string
}

const CAPACITY_ROWS: CapacityRow[] = [
  { label: 'SD video (480p stream)', need: 3, dir: 'down', note: 'Casual watching on one screen' },
  { label: 'HD video (1080p stream)', need: 8, dir: 'down', note: 'Netflix/YouTube high quality' },
  { label: '4K stream', need: 25, dir: 'down', note: 'Ultra HD on one screen' },
  { label: 'Cloud gaming (720p60)', need: 16, dir: 'down', note: 'GeForce Now / Xbox Cloud' },
  { label: 'HD group video call', need: 4, dir: 'up', note: 'Zoom/Meet gallery view' },
  { label: 'Cloud backup in use', need: 10, dir: 'up', note: 'Photos syncing while you work' },
]

type Capacity = 'yes' | 'marginal' | 'no'

function capacityFor(need: number, have: number | null): Capacity {
  if (have == null || !Number.isFinite(have)) return 'no'
  if (have >= need * 1.25) return 'yes'
  if (have >= need) return 'marginal'
  return 'no'
}

function bloatGrade(deltaMs: number | null): { label: string; tone: 'good' | 'ok' | 'bad' } | null {
  if (deltaMs == null || !Number.isFinite(deltaMs)) return null
  if (deltaMs < 30) return { label: 'A: calls stay smooth under load', tone: 'good' }
  if (deltaMs < 60) return { label: 'B: minor lag while uploading', tone: 'ok' }
  if (deltaMs < 150) return { label: 'C: calls may stutter during big transfers', tone: 'bad' }
  return { label: 'F: heavy buffering under load (bufferbloat)', tone: 'bad' }
}

function fmtStamp(at: number): string {
  const d = new Date(at)
  const sameDay = d.toDateString() === new Date().toDateString()
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return sameDay ? time : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`
}

/* ------------------------------- component -------------------------------- */

const PHASE_STEPS: Array<{ key: Phase; label: string }> = [
  { key: 'latency', label: 'Ping' },
  { key: 'download', label: 'Download' },
  { key: 'upload', label: 'Upload' },
]

const UNIT_MODES: Array<{ key: SpeedUnit; label: string }> = [
  { key: 'mbps', label: 'Mbps' },
  { key: 'mBps', label: 'MB/s' },
  { key: 'both', label: 'Both' },
]

/* Unit suffix beside the big live number; 'both' carries none because the
   formatted string itself already names both units. */
const LIVE_UNIT: Record<SpeedUnit, string> = { mbps: 'Mbps', mBps: 'MB/s', both: '' }

export function SpeedTestTool() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [liveValue, setLiveValue] = useState('')
  const [liveHint, setLiveHint] = useState('')
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<SpeedResult | null>(null)

  // Display units: Mbps (the internet's convention), MB/s (what a download
  // dialog shows), or both at once. Persisted per browser and flippable
  // mid-run — the live loops read it through a ref so changing the display
  // never restarts or disturbs a measurement.
  const [unitsDraft, setUnitsDraft] = useDraft<'mbps' | 'mBps' | 'both'>('sow-speed-units-v1', 'both')
  const unitsRef = useRef(unitsDraft)
  useEffect(() => {
    unitsRef.current = unitsDraft
  }, [unitsDraft])

  // Run history: rendered only after mount (the load effect fills it), so
  // server render and first paint agree — no hydration mismatch. A corrupt
  // or blocked store means an empty list, never an error.
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          setHistory(parsed.filter(isHistoryEntry).slice(0, HISTORY_MAX))
        }
      }
    } catch {
      /* corrupt JSON or storage unavailable — start empty, run in-memory */
    }
    setHistoryLoaded(true)
  }, [])
  useEffect(() => {
    if (!historyLoaded) return
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
    } catch {
      /* private mode / quota — history stays in memory for this visit */
    }
  }, [history, historyLoaded])

  // Newest first, FIFO-capped at 5. Appended from the run handler only when
  // a run actually completed (not stopped early, and it moved real data).
  const pushHistory = useCallback((entry: { downMbps: number | null; upMbps: number | null }) => {
    setHistory((h) => [{ at: Date.now(), downMbps: entry.downMbps, upMbps: entry.upMbps }, ...h].slice(0, HISTORY_MAX))
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    try {
      window.localStorage.removeItem(HISTORY_KEY)
    } catch {
      /* storage unavailable — the in-memory list is cleared regardless */
    }
  }, [])

  // Guards a run against a stale async tail (stop pressed, second run, or
  // the view unmounting mid-measurement).
  const runIdRef = useRef(0)
  const stopRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)

  const running = phase === 'latency' || phase === 'download' || phase === 'upload'

  const stop = useCallback(() => {
    stopRef.current = true
    abortRef.current?.abort()
  }, [])

  const run = useCallback(async () => {
    const runId = runIdRef.current + 1
    runIdRef.current = runId
    const stale = () => runIdRef.current !== runId || stopRef.current

    // Each phase gets its own controller: a download aborted at its byte
    // cap must not leave a dead controller for the upload phase.
    let controller = new AbortController()
    const rotateController = () => {
      controller = new AbortController()
      abortRef.current = controller
      return controller
    }
    abortRef.current = controller
    stopRef.current = false
    setError(null)
    setResult(null)
    setProgress(0)

    const out: SpeedResult = { ...EMPTY_RESULT }

    try {
      /* ------------------------------ latency ----------------------------- */
      setPhase('latency')
      setLiveHint('Timing small probes')
      setLiveValue('…')

      const samples: number[] = []
      for (let i = 0; i < PING_COUNT; i++) {
        if (stale()) break
        setProgress((i + 1) / PING_COUNT)
        try {
          const t0 = performance.now()
          const res = await fetch(`${DOWN_URL}0`, {
            cache: 'no-store',
            credentials: 'omit',
            signal: controller.signal,
          })
          await res.arrayBuffer()
          const ms = performance.now() - t0
          if (i === 0) {
            // First probe pays the TCP/TLS handshake — use it for the edge
            // location label, not for the ping.
            const city = res.headers.get('city')
            const colo = res.headers.get('cf-meta-colo')
            if (city || colo) {
              out.server = `Cloudflare ${city ?? ''} (${colo ?? 'edge'})`
                .replace(/\s+/g, ' ')
                .trim()
            }
            continue
          }
          samples.push(ms)
        } catch (err) {
          if (stopRef.current) break
          throw new Error(
            err instanceof Error && err.name === 'AbortError'
              ? 'Stopped.'
              : 'Could not reach the measurement endpoint (speed.cloudflare.com). A VPN, firewall or ad blocker may be blocking it.',
          )
        }
      }

      if (samples.length >= 2) {
        out.idleMs = median(samples)
        let jitterSum = 0
        for (let i = 1; i < samples.length; i++) {
          jitterSum += Math.abs(samples[i] - samples[i - 1])
        }
        out.jitterMs = jitterSum / (samples.length - 1)
      }
      if (stale()) {
        setResult({ ...out, stoppedEarly: true })
        setPhase('done')
        setLiveValue('')
        setLiveHint('')
        return
      }

      /* ----------------------------- download ----------------------------- */
      setPhase('download')
      setLiveHint('Pulling parallel streams')
      controller = rotateController()

      const loadedSamples: number[] = []
      const loadedTimer = window.setInterval(() => {
        void (async () => {
          try {
            const c = new AbortController()
            const t = setTimeout(() => c.abort(), 4_000)
            const t0 = performance.now()
            await fetch(`${DOWN_URL}0`, {
              cache: 'no-store',
              credentials: 'omit',
              signal: c.signal,
            })
            clearTimeout(t)
            loadedSamples.push(performance.now() - t0)
          } catch {
            /* a dropped probe is noise, not an error */
          }
        })()
      }, LOADED_PROBE_MS)

      const downStart = performance.now()
      let downBytes = 0
      try {
        while (!stale()) {
          const elapsed = performance.now() - downStart
          if (elapsed >= DOWN_MAX_MS || downBytes >= DOWN_MAX_BYTES) break

          const pull = async (): Promise<void> => {
            const res = await fetch(`${DOWN_URL}${DOWN_PER_STREAM}`, {
              cache: 'no-store',
              credentials: 'omit',
              signal: controller.signal,
            })
            if (!res.ok || !res.body) {
              throw new Error('the measurement endpoint refused a download stream')
            }
            const reader = res.body.getReader()
            for (;;) {
              const { done, value } = await reader.read()
              if (done) break
              downBytes += value.byteLength
              if (stale() || downBytes >= DOWN_MAX_BYTES) controller.abort()
              const el = Math.max(1, performance.now() - downStart)
              setLiveValue(fmtSpeed(((downBytes * 8) / el) / 1000, unitsRef.current))
              setProgress(Math.min(1, Math.max(el / DOWN_MAX_MS, downBytes / DOWN_MAX_BYTES)))
            }
          }

          const settled = await Promise.allSettled(
            Array.from({ length: DOWN_STREAMS }, () => pull()),
          )
          // A non-abort failure on every stream is a real error; aborts
          // (stop button or byte cap) are expected control flow. The type
          // predicate does the narrowing that union inference cannot reach
          // on its own across the && chain.
          const realFailure = settled.find(
            (r): r is PromiseRejectedResult =>
              r.status === 'rejected' &&
              r.reason instanceof Error &&
              r.reason.name !== 'AbortError',
          )
          if (realFailure && !stale()) throw realFailure.reason
        }
      } catch (err) {
        window.clearInterval(loadedTimer)
        if (!stopRef.current) {
          const msg = err instanceof Error ? err.message : 'network error'
          throw new Error(`Download measurement failed: ${msg}`)
        }
      }
      window.clearInterval(loadedTimer)

      const downElapsed = Math.max(1, performance.now() - downStart)
      if (downBytes > 0) {
        out.downBytes = downBytes
        out.downMbps = (downBytes * 8) / downElapsed / 1000
      }
      if (loadedSamples.length > 0 && out.idleMs != null) {
        out.loadedMs = median(loadedSamples)
      }
      if (stale()) {
        setResult({ ...out, stoppedEarly: true })
        setPhase('done')
        setLiveValue('')
        setLiveHint('')
        return
      }

      /* ------------------------------ upload ------------------------------ */
      setPhase('upload')
      setLiveHint('Sending parallel payloads')
      controller = rotateController()
      const payload = makePayload(UP_PER_POST)

      const upStart = performance.now()
      let upBytes = 0
      try {
        while (!stale()) {
          const elapsed = performance.now() - upStart
          if (elapsed >= UP_MAX_MS || upBytes >= UP_MAX_BYTES) break

          const settled = await Promise.allSettled(
            Array.from(
              { length: UP_STREAMS },
              () =>
                fetch(UP_URL, {
                  method: 'POST',
                  body: payload,
                  cache: 'no-store',
                  credentials: 'omit',
                  signal: controller.signal,
                }),
            ),
          )
          // Only completed POSTs moved data; aborted ones moved a partial
          // body that cannot be timed honestly, so they count as zero.
          const okCount = settled.filter((r) => r.status === 'fulfilled').length
          if (!stale() && okCount > 0) upBytes += UP_PER_POST * okCount

          const realFailure = settled.find(
            (r): r is PromiseRejectedResult =>
              r.status === 'rejected' &&
              r.reason instanceof Error &&
              r.reason.name !== 'AbortError',
          )
          if (realFailure && !stale() && upBytes === 0) throw realFailure.reason

          const el = Math.max(1, performance.now() - upStart)
          setLiveValue(fmtSpeed(((upBytes * 8) / el) / 1000, unitsRef.current))
          setProgress(Math.min(1, Math.max(el / UP_MAX_MS, upBytes / UP_MAX_BYTES)))
        }
      } catch (err) {
        if (!stopRef.current) {
          const msg = err instanceof Error ? err.message : 'network error'
          throw new Error(`Upload measurement failed: ${msg}`)
        }
      }

      const upElapsed = Math.max(1, performance.now() - upStart)
      if (upBytes > 0) {
        out.upBytes = upBytes
        out.upMbps = (upBytes * 8) / upElapsed / 1000
      }

      out.stoppedEarly = stopRef.current
      setResult({ ...out })
      setPhase('done')
      setLiveValue('')
      setLiveHint('')
      setProgress(1)
      if (!out.stoppedEarly && (out.downMbps != null || out.upMbps != null)) {
        pushHistory({ downMbps: out.downMbps, upMbps: out.upMbps })
      }
    } catch (err) {
      if (runIdRef.current !== runId) return
      setError(err instanceof Error ? err.message : 'The measurement failed unexpectedly.')
      setPhase('done')
      setLiveValue('')
      setLiveHint('')
    } finally {
      if (runIdRef.current === runId) abortRef.current = null
    }
  }, [pushHistory])

  /* -------------------------------- render -------------------------------- */

  const phaseIndex = PHASE_STEPS.findIndex((p) => p.key === phase)
  const stepsDone = (i: number) =>
    (phase === 'done' && result != null) || (phaseIndex > i && phaseIndex >= 0)

  const capacity = result
    ? CAPACITY_ROWS.map((row) => ({
        ...row,
        status: capacityFor(row.need, row.dir === 'down' ? result.downMbps : result.upMbps),
      }))
    : []

  const bloat =
    result && result.loadedMs != null && result.idleMs != null
      ? bloatGrade(result.loadedMs - result.idleMs)
      : null

  return (
    <section aria-label="Connection speed measurement" className="space-y-4">
      {/* ------------------------------------------------------------ stage */}
      <div className="rounded-xl border bg-card p-5 sm:p-6" data-testid="speed-stage" data-phase={phase}>
        {/* phase stepper + display-units control (flippable mid-run) */}
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <ol className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Measurement phases">
            {PHASE_STEPS.map((step, i) => {
              const active = phase === step.key
              const done = stepsDone(i)
              return (
                <li
                  key={step.key}
                  data-speed-phase={step.key}
                  className={
                    'flex items-center gap-1.5 text-sm ' +
                    (active
                      ? 'font-medium text-foreground'
                      : done
                        ? 'text-muted-foreground'
                        : 'text-muted-foreground/60')
                  }
                >
                  <span
                    className={
                      'flex size-5 items-center justify-center rounded-full border text-[10px] font-semibold ' +
                      (active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground/70')
                    }
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  {step.label}
                </li>
              )
            })}
          </ol>

          {/* Mbps is what the internet reports; MB/s is what a download
              dialog shows. Show either or both — remembered per browser. */}
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <div role="group" aria-label="Speed units" data-testid="speed-units" className="flex gap-1.5">
              {UNIT_MODES.map((mode) => (
                <button
                  key={mode.key}
                  type="button"
                  data-unit={mode.key}
                  aria-pressed={unitsDraft === mode.key}
                  onClick={() => setUnitsDraft(mode.key)}
                  className={
                    'inline-flex h-8 items-center rounded-full px-3 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none ' +
                    (unitsDraft === mode.key
                      ? 'bg-primary font-medium text-primary-foreground'
                      : 'border bg-background text-foreground hover:bg-accent')
                  }
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">1 MB/s = 8 Mbps</p>
          </div>
        </div>

        {/* live readout */}
        <div className="mt-5 flex min-h-[88px] flex-col justify-center rounded-lg border bg-muted/30 px-5 py-4">
          {phase === 'idle' && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Press start. The test runs three phases (ping, download, upload) and takes about
              fifteen seconds. It transfers real data (capped at roughly 48 MB down and 12 MB up)
              so the numbers are real too.
            </p>
          )}
          {running && (
            <>
              <p
                className="font-display text-4xl font-semibold tabular-nums tracking-[-0.02em] sm:text-5xl"
                data-testid="speed-live"
              >
                {liveValue || '…'}
                {phase === 'latency' ? (
                  <span className="ml-1 text-base font-medium text-muted-foreground">ms</span>
                ) : LIVE_UNIT[unitsDraft] ? (
                  <span className="ml-1 text-base font-medium text-muted-foreground">
                    {LIVE_UNIT[unitsDraft]}
                  </span>
                ) : null}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {PHASE_STEPS[phaseIndex]?.label} · {liveHint}
              </p>
            </>
          )}
          {phase === 'done' && !error && (
            <p className="text-sm text-muted-foreground">
              {result?.stoppedEarly
                ? 'Measurement stopped early; partial results below.'
                : 'Measurement complete. Results and what your line can carry are below.'}
            </p>
          )}
          {phase === 'done' && error && (
            <p className="flex items-start gap-2 text-sm text-destructive" data-testid="speed-error">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>

        {/* progress */}
        {running && (
          <div
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Measurement progress"
          >
            <div
              className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-200 motion-reduce:transition-none"
              style={{ transform: `scaleX(${Math.min(Math.max(progress, 0), 1)})` }}
            />
          </div>
        )}

        {/* controls */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {running ? (
            <Button variant="outline" onClick={stop} data-testid="speed-stop">
              Stop
            </Button>
          ) : (
            <Button onClick={() => void run()} disabled={running} data-testid="speed-start">
              {phase === 'done' ? (
                <>
                  <RotateCcw className="size-4" aria-hidden="true" /> Run again
                </>
              ) : (
                <>
                  <Gauge className="size-4" aria-hidden="true" /> Start the test
                </>
              )}
            </Button>
          )}
          <p className="text-xs text-muted-foreground">
            Measured against Cloudflare&apos;s public speed endpoints from this browser: no app,
            no account, nothing stored.
          </p>
        </div>
      </div>

      {/* ---------------------------------------------------------- results */}
      {result && (result.downMbps != null || result.upMbps != null || result.idleMs != null) && (
        <div className="rounded-xl border bg-card p-5 sm:p-6" role="status" aria-live="polite" data-testid="speed-results">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Your numbers</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border p-3.5" data-testid="speed-down">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <ArrowDown className="size-3.5" aria-hidden="true" /> Download
              </dt>
              <dd className="mt-1.5 font-display text-xl font-semibold tabular-nums">
                {unitsDraft === 'both' ? fmtMbps(result.downMbps) : fmtSpeed(result.downMbps, unitsDraft)}
              </dd>
              {unitsDraft === 'both' && (
                <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {fmtMBs(result.downMbps)}
                </dd>
              )}
            </div>
            <div className="rounded-lg border p-3.5" data-testid="speed-up">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <ArrowUp className="size-3.5" aria-hidden="true" /> Upload
              </dt>
              <dd className="mt-1.5 font-display text-xl font-semibold tabular-nums">
                {unitsDraft === 'both' ? fmtMbps(result.upMbps) : fmtSpeed(result.upMbps, unitsDraft)}
              </dd>
              {unitsDraft === 'both' && (
                <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {fmtMBs(result.upMbps)}
                </dd>
              )}
            </div>
            <div className="rounded-lg border p-3.5" data-testid="speed-ping">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Timer className="size-3.5" aria-hidden="true" /> Ping
              </dt>
              <dd className="mt-1.5 font-display text-xl font-semibold tabular-nums">
                {fmtMs(result.idleMs)}
              </dd>
            </div>
            <div className="rounded-lg border p-3.5" data-testid="speed-jitter">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Activity className="size-3.5" aria-hidden="true" /> Jitter
              </dt>
              <dd className="mt-1.5 font-display text-xl font-semibold tabular-nums">
                {fmtMs(result.jitterMs)}
              </dd>
            </div>
            <div className="col-span-2 rounded-lg border p-3.5 sm:col-span-1" data-testid="speed-bloat">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Activity className="size-3.5" aria-hidden="true" /> Under load
              </dt>
              <dd className="mt-1.5 text-sm font-medium">
                {result.loadedMs != null && result.idleMs != null
                  ? `+${Math.max(0, Math.round(result.loadedMs - result.idleMs))} ms vs idle`
                  : 'not sampled'}
              </dd>
              {bloat && (
                <dd
                  className={
                    'mt-1 text-xs ' +
                    (bloat.tone === 'good'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : bloat.tone === 'ok'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-red-600 dark:text-red-400')
                  }
                >
                  {bloat.label}
                </dd>
              )}
            </div>
          </dl>

          <p className="mt-4 text-xs text-muted-foreground" data-testid="speed-transfer">
            This run transferred {fmtMb(result.downBytes)} down and {fmtMb(result.upBytes)} up
            {result.server ? ` · measured against ${result.server}` : ''}.
          </p>
        </div>
      )}

      {/* --------------------------------------------------------- capacity */}
      {result && capacity.length > 0 && (
        <div className="rounded-xl border bg-card p-5 sm:p-6" data-testid="speed-capacity">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">
            What your line can carry
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Computed from the measurement above, with headroom built in: a pass needs 25% more
            than the requirement, so a call does not drop the moment something else starts.
          </p>
          <ul className="mt-4 divide-y">
            {capacity.map((row) => (
              <li key={row.label} className="flex items-center gap-3 py-2.5" data-capacity={row.status}>
                <span
                  className={
                    'flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ' +
                    (row.status === 'yes'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : row.status === 'marginal'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        : 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400')
                  }
                  aria-hidden="true"
                >
                  {row.status === 'yes' ? '✓' : row.status === 'marginal' ? '~' : '✕'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{row.label}</span>
                  <span className="block text-xs text-muted-foreground">{row.note}</span>
                </span>
                <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                  needs {row.need} Mbps ≈ {fmtMBsPlain(row.need)} {row.dir}
                </span>
              </li>
            ))}
          </ul>
          {(result.downMbps != null || result.upMbps != null) && (
            <div className="mt-4 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
              <p data-testid="speed-eta-down">
                10 GB download at your speed:{' '}
                <span className="font-medium text-foreground">
                  {fmtDuration(10_000_000_000, result.downMbps)}
                </span>
              </p>
              <p data-testid="speed-eta-up">
                500 MB upload at your speed:{' '}
                <span className="font-medium text-foreground">
                  {fmtDuration(500_000_000, result.upMbps)}
                </span>
              </p>
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------- history */}
      {historyLoaded && history.length > 0 && (
        <div className="rounded-xl border bg-card p-5 sm:p-6" data-testid="speed-history">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.02em]">
              <History className="size-4" aria-hidden="true" /> Last {history.length} completed run{history.length === 1 ? '' : 's'}
            </h2>
            <TwoStepClear
              question="Erase all past runs?"
              onErase={clearHistory}
              trigger="Clear"
              testId="speed-history-clear"
            />
          </div>
          <ul className="mt-3 divide-y">
            {history.map((h) => (
              <li key={h.at} data-testid="speed-history-row" className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm">
                <span className="w-24 shrink-0 text-xs tabular-nums text-muted-foreground">{fmtStamp(h.at)}</span>
                <span className="flex items-center gap-1 tabular-nums">
                  <ArrowDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {fmtSpeed(h.downMbps, unitsDraft)}
                </span>
                <span className="flex items-center gap-1 tabular-nums">
                  <ArrowUp className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {fmtSpeed(h.upMbps, unitsDraft)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Kept on this device only (localStorage, last 5); clearing the site data clears it too; the Clear button wipes it now.
          </p>
        </div>
      )}

      <PrivacyStrip detail="The measurement talks directly to Cloudflare's public speed endpoints from this tab; ShareOnWeb's servers are never in the path. Your units choice and your last five results are remembered in this browser's localStorage: the history stays in this browser and nothing is uploaded, and the Clear button (or wiping site data) removes it. Nothing about your connection is stored anywhere else." />
    </section>
  )
}
