'use client'

// Shared surface for the three AI tools: the meter chip, the honest
// server-assisted notice, and the "AI is not wired up yet" card. One place,
// because the owner's rule is explicit — never promise local processing when
// the data leaves the device, and always show the limits plainly.

import { Loader2, Server, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AiCallError, useAiStatus, useLocalUsage } from '@/lib/ai-usage'

/** "AI · 4 of 25 used today" — reads the server status, falls back to the
 *  local day counter when the status fetch has not landed yet. */
export function AiMeter() {
  const { status } = useAiStatus()
  const localUsed = useLocalUsage()
  if (!status) return null
  const used = Math.max(status.limits.dailyPerIp - status.usage.remainingToday, localUsed)
  const left = Math.max(0, status.limits.dailyPerIp - used)
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-accent/60 px-3 py-1 text-xs font-medium text-muted-foreground">
      <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
      AI · {left} of {status.limits.dailyPerIp} left today
      {status.mock ? ' (mock)' : ''}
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

/** The run button shared by the three tools. */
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
  return (
    <Button onClick={onClick} disabled={running || disabled} className="h-11 gap-2">
      {running ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
      {running ? 'Working…' : label}
    </Button>
  )
}
