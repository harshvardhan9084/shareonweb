'use client'

// Shared surface for the three AI tools: the meter chip, the honest
// server-assisted notice, the provenance caption, and the "AI is not wired
// up yet" card. One place, because the owner's rule is explicit — never
// promise local processing when the data leaves the device, and always show
// the limits plainly.

import { useEffect, useState } from 'react'
import { Loader2, Server, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AiCallError, useAiStatus, useLocalUsage } from '@/lib/ai-usage'

/** UTC HH:MM out of the status payload's resetAt — epoch ms per the limiter
 *  (an ISO string is tolerated defensively, the wire shape may move). Empty
 *  string when unusable, so the chip simply omits the reset time instead of
 *  showing a wrong one. */
function utcClock(resetAt: unknown): string {
  const d =
    typeof resetAt === 'number' && Number.isFinite(resetAt)
      ? new Date(resetAt)
      : typeof resetAt === 'string' && resetAt.trim() !== ''
        ? new Date(resetAt)
        : null
  if (!d || Number.isNaN(d.getTime())) return ''
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

/** "AI · 4 of 25 used today" — reads the server status, falls back to the
 *  local day counter when the status fetch has not landed yet. When the
 *  payload carries the daily reset time, the chip says when the count
 *  clears ("· resets 00:00 UTC") instead of leaving the user to guess. */
export function AiMeter() {
  const { status } = useAiStatus()
  const localUsed = useLocalUsage()
  if (!status) return null
  const used = Math.max(status.limits.dailyPerIp - status.usage.remainingToday, localUsed)
  const left = Math.max(0, status.limits.dailyPerIp - used)
  const resetHm = utcClock(status.usage.resetAt)
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-accent/60 px-3 py-1 text-xs font-medium text-muted-foreground">
      <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
      AI · {left} of {status.limits.dailyPerIp} left today
      {status.mock ? ' (mock)' : ''}
      {resetHm ? ` · resets ${resetHm} UTC` : ''}
    </span>
  )
}

/** The honesty line every AI tool carries under the action area. */
export function AiNotice() {
  return (
    <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
      <Server className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
      This tool runs on ShareOnWeb&apos;s server: your text is sent to the AI
      provider, used to build the answer, and never stored — no logs, no
      database, nothing kept. It is the one toolbox category that is not
      fully on-device, and it says so everywhere.
    </p>
  )
}

/** "Via {model} · {provider}" — provenance caption for an AI output. Tools
 *  render it right under the result with whatever the gateway reported for
 *  that run; when neither is present it renders nothing, so it can sit in
 *  JSX unconditionally. It states only what actually produced the text
 *  above it — no branding, no claims beyond the wire payload. */
export function AiModelLine({ model, provider }: { model?: string; provider?: string }) {
  const parts = [model, provider].filter((s): s is string => typeof s === 'string' && s.trim() !== '')
  if (parts.length === 0) return null
  return <p className="mt-2 text-xs text-muted-foreground">Via {parts.join(' · ')}</p>
}

/** Shown instead of the working tool while the owner's keys are absent —
 *  actionable for the owner, honest for visitors. */
export function AiSetupCard({ compact = false }: { compact?: boolean }) {
  const { status, statusError, recheck } = useAiStatus()
  if (status === null) {
    if (statusError) {
      // Honest failure state: say the status check is unreachable and offer a
      // way back, instead of spinning forever.
      return (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4 text-sm text-muted-foreground">
          <span>Couldn&apos;t reach the AI status check.</span>
          <Button variant="outline" size="sm" onClick={recheck}>
            Retry
          </Button>
        </div>
      )
    }
    return (
      <div className="flex items-center gap-2 rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Checking AI availability…
      </div>
    )
  }
  if (status.configured) return null
  return (
    <div className="rounded-lg border border-dashed bg-card p-4 sm:p-6">
      <h3 className="font-display text-base font-semibold">AI is not wired up yet</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {compact ? null : (
          <>
            The AI tools on this site run on the site owner&apos;s own AI
            provider keys, set through environment variables. None are set on
            this deployment yet, so there is nothing to call — nothing is
            half-configured, nothing pretends to work.
            <br />
          </>
        )}
        The rest of ShareOnWeb keeps working: every tool on this site either
        runs on your device or between two devices, and none of them need
        this.
      </p>
    </div>
  )
}

/** Turn an AiCallError into the line under the button. */
export function AiErrorLine({ error }: { error: AiCallError | null }) {
  if (!error) return null
  const extra =
    error.kind === 'quota' && error.retryAfterSec && error.retryAfterSec > 60
      ? ' The counter resets at midnight UTC.'
      : ''
  return (
    <p role="alert" className="mt-2 text-sm text-destructive">
      {error.message}
      {extra}
    </p>
  )
}

/** The run button shared by the AI tools. AI calls can legitimately run for
 *  tens of seconds, so while a call is in flight the label carries a live
 *  seconds counter ("Working… 8s") — a static "Working…" on an up-to-90s
 *  request reads as a hang. The start point is stamped in the click handler
 *  (the event itself — never synchronously inside an effect), every run
 *  restarts the counter from zero, the 1s ticker is cleaned up when the run
 *  ends or the component unmounts, and idle shows the plain label again. */
export function AiRunButton({
  onClick,
  running,
  label,
  disabled,
}: {
  onClick: () => void
  running: boolean
  label: string
  disabled?: boolean
}) {
  const [startMs, setStartMs] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState(0)
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [running])
  const elapsed = startMs !== null ? Math.max(0, Math.floor((nowMs - startMs) / 1000)) : 0
  return (
    <Button
      onClick={() => {
        const started = Date.now()
        setStartMs(started)
        setNowMs(started)
        onClick()
      }}
      disabled={running || disabled}
      className="h-11 gap-2"
    >
      {running ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
      {running ? `Working… ${elapsed}s` : label}
    </Button>
  )
}
