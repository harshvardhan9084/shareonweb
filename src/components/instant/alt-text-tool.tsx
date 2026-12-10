'use client'

// Alt Text Generator — accessibility-first image descriptions, gateway-backed
// with consent up front. The image is previewed and read on this device (a
// FileReader data URL); nothing about it is kept. The run itself is the one
// thing that is not local: the picture bytes go to ShareOnWeb's AI gateway
// (/api/ai/alt-text) for that single run, the model returns strict JSON
// (three concise screen-reader candidates plus a 2-4 sentence description,
// normalized server-side), and the gateway keeps nothing. The consent
// checkbox below exists so that data flow is an explicit choice, asked once
// per visit and never remembered — the ONLY thing this tool persists is the
// Concise/Detailed mode (sow-alttext-settings-v1).
//
// The client fetch mirrors ai-usage.ts's callAiTask() shape exactly; that
// module's task union is fixed and the file sits outside this tool's
// boundary, so the alt-text variant lives here — same endpoint shape, same
// headers, same 90s honest timeout, same AiCallError kinds, and the same
// local day-meter bump the shared AiMeter chip reads.

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Eraser, Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  copyWithFeedback,
  DropZone,
  formatBytes,
  PrivacyStrip,
  useRunShortcut,
} from '@/components/instant/instant-kit'
import {
  AiErrorLine,
  AiMeter,
  AiModelLine,
  AiNotice,
  AiSetupCard,
} from '@/components/instant/ai-panel'
import { AiCallError } from '@/lib/ai-usage'
import { useToolSettings } from '@/hooks/use-tool-settings'

type AltTextMode = 'concise' | 'detailed'

interface AltTextSettings {
  mode: AltTextMode
}

// Module-scope const (useToolSettings doctrine) — the identity of this object
// is part of the autosave memo deps. It is the ONLY thing this tool stores.
const DEFAULTS: AltTextSettings = { mode: 'concise' }

// Mirror of the gateway's own guard in /api/ai/[task]: refuse an over-cap
// image before any bytes are read or sent, with the same honest ceiling.
const IMAGE_CAP_BYTES = 8_000_000

interface LocalImage {
  name: string
  size: number
  mime: string
  dataUrl: string
}

interface AltTextResult {
  alts: string[]
  description: string
  provider?: string
  model?: string
}

// The local day-meter bump — a faithful mirror of ai-usage.ts's private
// bumpLocal(): same versioned key, same event, so the shared AiMeter chip
// updates the instant a run lands, exactly as it does for the other AI tools.
// Nothing here ever touches the image.
function bumpLocalAiUsage(): void {
  try {
    const day = new Date().toISOString().slice(0, 10)
    const raw = window.localStorage.getItem('sow-ai-usage-v1')
    const parsed = raw ? (JSON.parse(raw) as Partial<{ day: string; used: number }>) : null
    const used =
      parsed && parsed.day === day && Number.isFinite(parsed.used) ? (parsed.used as number) + 1 : 1
    window.localStorage.setItem('sow-ai-usage-v1', JSON.stringify({ day, used }))
    window.dispatchEvent(new Event('sow:ai-usage'))
  } catch {
    /* storage unavailable — the meter simply skips the instant bump */
  }
}

// One AI task call for 'alt-text' — the structural twin of ai-usage.ts's
// callAiTask(): same endpoint shape, same headers, same honest 90s timeout,
// same AiCallError kinds and messages, same unreadable-answer handling. The
// gateway answers { ok, alts, description, meta } for this task (it parses
// the model's JSON server-side, so the client never trusts a raw reply).
async function callAltText(payload: {
  image: string
  mime: string
  mode: AltTextMode
}): Promise<AltTextResult> {
  let res: Response
  try {
    res = await fetch('/api/ai/alt-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      // The server caps its own worst case (maxDuration on the AI routes),
      // but a dead network can still stall the fetch itself — 90s, then an
      // honest timeout instead of an endless "Working…".
      signal: AbortSignal.timeout(90_000),
    })
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new AiCallError('The AI call took too long — try again.', 'error')
    }
    throw new AiCallError('Could not reach the AI service — check your connection and try again.', 'error')
  }
  let json: {
    ok?: boolean
    alts?: unknown
    description?: unknown
    error?: string
    provider?: string
    model?: string
  }
  try {
    json = (await res.json()) as typeof json
  } catch {
    throw new AiCallError('The AI service answered something unreadable.', 'error')
  }
  if (!res.ok || !json.ok || !Array.isArray(json.alts) || typeof json.description !== 'string') {
    const retryAfter = Number(res.headers.get('Retry-After') || 0) || undefined
    if (res.status === 429) {
      throw new AiCallError(json.error || 'Rate limited — try again shortly.', 'quota', retryAfter)
    }
    if (res.status === 503) {
      throw new AiCallError(json.error || 'AI is not configured yet.', 'unconfigured')
    }
    throw new AiCallError(json.error || 'The AI answer failed.', 'error')
  }
  bumpLocalAiUsage()
  return {
    alts: json.alts
      .filter((a): a is string => typeof a === 'string')
      .map((a) => a.trim())
      .filter((a) => a.length > 0)
      .slice(0, 3),
    description: json.description,
    provider: json.provider,
    model: json.model,
  }
}

// The honest run timer — a faithful mirror of ai-panel.tsx's AiRunButton
// (start stamped in the click handler, 1s ticker cleaned up when the run
// ends or the component unmounts, "Working… Ns" while in flight). A local
// copy because the shared button takes no data-testid passthrough and
// ai-panel.tsx sits outside this file's boundary; min-h-[44px] keeps the
// touch target the AI tools promise.
function AltTextRunButton({
  onClick,
  running,
  disabled,
}: {
  onClick: () => void
  running: boolean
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
      data-testid="alttext-run"
      onClick={() => {
        const started = Date.now()
        setStartMs(started)
        setNowMs(started)
        onClick()
      }}
      disabled={running || disabled}
      className="min-h-[44px] gap-2"
    >
      {running ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Sparkles className="size-4" aria-hidden="true" />
      )}
      {running ? `Working… ${elapsed}s` : 'Generate alt text'}
    </Button>
  )
}

export function AltTextTool() {
  const [settings, set] = useToolSettings<AltTextSettings>('alttext', DEFAULTS)
  // Stored settings are merged over DEFAULTS by useToolSettings, but a stale
  // or hand-edited value must never leak into the request body.
  const mode: AltTextMode = settings.mode === 'detailed' ? 'detailed' : 'concise'

  const [file, setFile] = useState<LocalImage | null>(null)
  const [reading, setReading] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)
  // Component state, never persisted: a fresh mount starts unchecked, so
  // consent is asked once per visit and is never remembered.
  const [consent, setConsent] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  // Provenance of the displayed text, from the last successful run — set on
  // success, cleared wherever the result goes away. Not persisted: after a
  // reload the result simply carries no "Via" caption rather than a stale one.
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)
  const [result, setResult] = useState<AltTextResult | null>(null)
  const [copied, setCopied] = useState<number | 'desc' | null>(null)

  const onFiles = useCallback((files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setReading(true)
    setReadError(null)
    setResult(null)
    setMeta(null)
    setError(null)
    setCopied(null)
    if (!picked.type.startsWith('image/')) {
      setReadError('That file is not an image — drop a PNG, JPEG, WebP or GIF.')
      setReading(false)
      return
    }
    if (picked.size > IMAGE_CAP_BYTES) {
      setReadError(
        `That image is ${formatBytes(picked.size)} — over the ${formatBytes(IMAGE_CAP_BYTES)} the AI gateway accepts. Compress or resize it first.`,
      )
      setReading(false)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        setFile({
          name: picked.name,
          size: picked.size,
          mime: picked.type || 'image/png',
          dataUrl: reader.result,
        })
      } else {
        setReadError('That file could not be read on this device.')
      }
      setReading(false)
    }
    reader.onerror = () => {
      setReadError('That file could not be read on this device.')
      setReading(false)
    }
    reader.readAsDataURL(picked)
  }, [])

  const run = useCallback(async () => {
    if (!file || !consent || running) return
    setRunning(true)
    setError(null)
    setCopied(null)
    try {
      const res = await callAltText({ image: file.dataUrl, mime: file.mime, mode })
      setResult({ alts: res.alts, description: res.description })
      setMeta({ model: res.model, provider: res.provider })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [file, consent, running, mode])

  const copyOne = useCallback(async (text: string, which: number | 'desc') => {
    // copyWithFeedback awaits the clipboard write and toasts the house line
    // on failure; the "Copied" flip only happens on a confirmed write.
    const ok = await copyWithFeedback(text)
    if (ok) {
      setCopied(which)
      window.setTimeout(() => setCopied(null), 1500)
    }
  }, [])

  const clearAll = useCallback(() => {
    setFile(null)
    setReading(false)
    setReadError(null)
    setResult(null)
    setMeta(null)
    setError(null)
    setCopied(null)
    // Consent is deliberately left as the user set it: it was given for this
    // visit and is never stored, so a fresh page load asks again.
  }, [])

  const ready = file !== null && consent

  useRunShortcut(() => {
    if (ready) void run()
  })

  return (
    <div>
      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>
      <div className="mt-4">
        <DropZone
          onFiles={onFiles}
          accept="image/*"
          multiple={false}
          title="Drop one image"
          hint="PNG, JPEG, WebP or GIF — previewed here; the AI sees it only when you run it below"
        />
      </div>
      {reading && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the image on this
          device…
        </p>
      )}
      {readError && <p role="alert" className="mt-3 text-sm text-destructive">{readError}</p>}

      {file && (
        <figure className="mt-4">
          <div
            className="flex max-h-80 items-center justify-center overflow-hidden rounded-xl border p-4"
            style={{
              backgroundImage:
                'repeating-conic-gradient(rgba(127,127,127,0.16) 0% 25%, transparent 0% 50%)',
              backgroundSize: '18px 18px',
            }}
          >
            <img
              src={file.dataUrl}
              alt="Preview of the image you selected — the AI has not described it yet"
              data-testid="alttext-preview"
              className="max-h-72 w-auto max-w-full rounded-md object-contain"
            />
          </div>
          <figcaption data-testid="alttext-file" className="mt-2 text-xs text-muted-foreground">
            Loaded: {file.name} · {formatBytes(file.size)}
          </figcaption>
        </figure>
      )}

      <div className="mt-4">
        <div
          role="group"
          aria-label="Description detail"
          data-testid="alttext-mode"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-medium text-muted-foreground">Detail:</span>
          <button
            type="button"
            aria-pressed={mode === 'concise'}
            data-testid="alttext-mode-concise"
            onClick={() => set({ mode: 'concise' })}
            className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            Concise
          </button>
          <button
            type="button"
            aria-pressed={mode === 'detailed'}
            data-testid="alttext-mode-detailed"
            onClick={() => set({ mode: 'detailed' })}
            className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            Detailed
          </button>
          <span className="text-xs text-muted-foreground">
            Default Concise — the choice is remembered in this browser; nothing else about this
            tool is.
          </span>
        </div>
      </div>

      <div className="mt-4 rounded-lg border bg-card p-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="alttext-consent"
            data-testid="alttext-consent"
            checked={consent}
            onCheckedChange={(v) => setConsent(v === true)}
            className="mt-0.5"
          />
          <div className="grid gap-1">
            <Label htmlFor="alttext-consent" className="text-sm font-medium leading-snug">
              Send this image to the AI gateway. The picture bytes leave this tab for this one run
              — nothing is stored.
            </Label>
            <p className="text-xs text-muted-foreground">
              Consent is asked once per visit — it is never remembered.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AltTextRunButton onClick={() => void run()} running={running} disabled={!ready} />
        <span className="text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
        {file && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clearAll}
            aria-label="Clear all — remove the image and the results from this tab"
          >
            <Eraser className="size-3.5" aria-hidden="true" /> Clear all
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      {result && (
        <div
          className="mt-4 rounded-lg border bg-card p-4 sm:p-6"
          role="status"
          aria-live="polite"
          aria-busy={running}
          data-testid="alttext-result"
        >
          <h3 className="font-display text-sm font-semibold">Alt-text candidates</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Each one is written for a screen reader to speak — paste it into the image&apos;s alt
            attribute.
          </p>
          <ul className="mt-3 space-y-2">
            {result.alts.map((alt, i) => (
              <li
                key={i}
                className="flex items-start justify-between gap-3 rounded-md border bg-background px-3 py-2.5"
              >
                <span className="text-sm leading-relaxed text-foreground/90">{alt}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  data-testid={`alttext-copy-${i + 1}`}
                  onClick={() => void copyOne(alt, i)}
                  aria-label={`Copy candidate ${i + 1} to the clipboard`}
                >
                  {copied === i ? (
                    <Check className="size-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Copy className="size-3.5" aria-hidden="true" />
                  )}
                  {copied === i ? 'Copied' : 'Copy'}
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t pt-4">
            <h3 className="font-display text-sm font-semibold">Longer description</h3>
            <p className="mt-2 text-sm leading-relaxed text-foreground/90">{result.description}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              data-testid="alttext-copy-desc"
              onClick={() => void copyOne(result.description, 'desc')}
              aria-label="Copy the longer description to the clipboard"
            >
              {copied === 'desc' ? (
                <Check className="size-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {copied === 'desc' ? 'Copied' : 'Copy description'}
            </Button>
          </div>
          <AiModelLine model={meta?.model} provider={meta?.provider} />
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="The image bytes go to the AI gateway for this one run — nothing is stored. Everything else on this page runs on your device; your settings (sow-alttext-settings-v1) hold only the mode. Consent is asked every visit and never remembered." />
    </div>
  )
}
