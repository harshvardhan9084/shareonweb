'use client'

// Audio Transcriber — a recorded file in, a transcript out, gateway-backed
// with consent up front. The file is read and previewed on this device (a
// FileReader data URL); nothing about it is kept. The run itself is the one
// thing that is not local: the audio bytes go to ShareOnWeb's AI gateway
// (/api/ai/transcribe) for that single run, the speech model transcribes
// them, plain text comes back, and the gateway keeps nothing. The consent
// checkbox below exists so that data flow is an explicit choice, asked once
// per visit and never remembered — and unlike the settings-carrying AI tools,
// this one persists NOTHING: no mode worth remembering, no localStorage key
// at all. The job is deliberately different from Voice Notes, which listens
// live through the browser's own speech engine; this page takes a file that
// already exists.
//
// The client fetch mirrors ai-usage.ts's callAiTask() shape exactly (that
// module's task union is fixed and the file sits outside this tool's
// boundary, so the transcribe variant lives here — same endpoint shape, same
// headers, same 90s honest timeout, same AiCallError kinds, and the same
// local day-meter bump the shared AiMeter chip reads).

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Download, Eraser, Loader2, Mic } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  copyWithFeedback,
  downloadBlob,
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

// Mirror of the gateway's own guard in /api/ai/[task]: refuse an over-cap
// audio file before any bytes are read or sent, with the same honest ceiling.
const AUDIO_CAP_BYTES = 8_000_000

const AUDIO_EXT_RE = /\.(wav|mp3|m4a|ogg|flac|aac|webm)$/i

interface LocalAudio {
  name: string
  size: number
  mime: string
  dataUrl: string
}

interface TranscribeResult {
  text: string
  provider?: string
  model?: string
}

// The local day-meter bump — a faithful mirror of ai-usage.ts's private
// bumpLocal(): same versioned key, same event, so the shared AiMeter chip
// updates the instant a run lands, exactly as it does for the other AI tools.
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

// One AI task call for 'transcribe' — the structural twin of ai-usage.ts's
// callAiTask(): same endpoint shape, same headers, same honest 90s timeout,
// same AiCallError kinds. The gateway answers { ok, text, meta } for this
// task. The base64 payload rides as a data URL; the gateway strips the
// envelope before the model sees it.
async function callTranscribe(payload: {
  audio: string
  mime: string
}): Promise<TranscribeResult> {
  let res: Response
  try {
    res = await fetch('/api/ai/transcribe', {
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
      throw new AiCallError('The AI call took too long. Try again.', 'error')
    }
    throw new AiCallError('Could not reach the AI service. Check your connection and try again.', 'error')
  }
  let json: {
    ok?: boolean
    text?: unknown
    error?: string
    provider?: string
    model?: string
  }
  try {
    json = (await res.json()) as typeof json
  } catch {
    throw new AiCallError('The AI service answered something unreadable.', 'error')
  }
  if (!res.ok || !json.ok || typeof json.text !== 'string') {
    const retryAfter = Number(res.headers.get('Retry-After') || 0) || undefined
    if (res.status === 429) {
      throw new AiCallError(json.error || 'Rate limited. Try again shortly.', 'quota', retryAfter)
    }
    if (res.status === 503) {
      throw new AiCallError(json.error || 'AI is not configured yet.', 'unconfigured')
    }
    throw new AiCallError(json.error || 'The AI answer failed.', 'error')
  }
  bumpLocalAiUsage()
  return { text: json.text, provider: json.provider, model: json.model }
}

// The honest run timer — a faithful mirror of ai-panel.tsx's AiRunButton
// (start stamped in the click handler, 1s ticker cleaned up when the run
// ends or the component unmounts, "Working… Ns" while in flight). A local
// copy because the shared button takes no data-testid passthrough and
// ai-panel.tsx sits outside this file's boundary; min-h-[44px] keeps the
// touch target the AI tools promise.
function TranscribeRunButton({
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
      data-testid="transcribe-run"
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
        <Mic className="size-4" aria-hidden="true" />
      )}
      {running ? `Working… ${elapsed}s` : 'Transcribe the audio'}
    </Button>
  )
}

export function TranscribeTool() {
  const [file, setFile] = useState<LocalAudio | null>(null)
  const [reading, setReading] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)
  // Component state, never persisted: a fresh mount starts unchecked, so
  // consent is asked once per visit and is never remembered.
  const [consent, setConsent] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)
  const [result, setResult] = useState<TranscribeResult | null>(null)
  const [copied, setCopied] = useState(false)

  const onFiles = useCallback((files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setReading(true)
    setReadError(null)
    setResult(null)
    setMeta(null)
    setError(null)
    setCopied(false)
    if (!picked.type.startsWith('audio/') && !AUDIO_EXT_RE.test(picked.name)) {
      setReadError('That file is not an audio file this page accepts. Drop a WAV, MP3, M4A, OGG, FLAC, AAC or WebM file.')
      setReading(false)
      return
    }
    if (picked.size > AUDIO_CAP_BYTES) {
      setReadError(
        `That file is ${formatBytes(picked.size)} which is over the ${formatBytes(AUDIO_CAP_BYTES)} the AI gateway accepts. Trim or compress it first.`,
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
          mime: picked.type || 'audio/wav',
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
    setCopied(false)
    try {
      const res = await callTranscribe({ audio: file.dataUrl, mime: file.mime })
      setResult({ text: res.text })
      setMeta({ model: res.model, provider: res.provider })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [file, consent, running])

  const copy = useCallback(async () => {
    if (!result) return
    const ok = await copyWithFeedback(result.text)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    }
  }, [result])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result.text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'transcript.txt')
  }, [result])

  const clearAll = useCallback(() => {
    setFile(null)
    setReading(false)
    setReadError(null)
    setResult(null)
    setMeta(null)
    setError(null)
    setCopied(false)
    // Consent is deliberately left as the user set it: it was given for this
    // visit and is never stored, so a fresh page load asks again.
  }, [])

  const ready = file !== null && consent && !running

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
          accept="audio/*,.wav,.mp3,.m4a,.ogg,.flac,.aac,.webm"
          multiple={false}
          title="Drop one audio file"
          hint="WAV, MP3, M4A, OGG, FLAC, AAC or WebM, up to 8 MB. Read here first; the AI hears it only when you run it below"
        />
      </div>
      {reading && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the audio on this device…
        </p>
      )}
      {readError && <p role="alert" className="mt-3 text-sm text-destructive">{readError}</p>}

      {file && (
        <div className="mt-4 rounded-xl border bg-card p-4" data-testid="transcribe-file">
          <p className="text-sm font-medium">{file.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatBytes(file.size)} · {file.mime} — previewed here, nothing sent yet
          </p>
          <audio controls src={file.dataUrl} className="mt-3 w-full" aria-label="Preview of the audio you selected" />
        </div>
      )}

      <div className="mt-4 rounded-lg border bg-card p-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="transcribe-consent"
            data-testid="transcribe-consent"
            checked={consent}
            onCheckedChange={(v) => setConsent(v === true)}
            className="mt-0.5"
          />
          <div className="grid gap-1">
            <Label htmlFor="transcribe-consent" className="text-sm font-medium leading-snug">
              Send this audio to the AI gateway. The audio bytes leave this tab for this one run; nothing is stored.
            </Label>
            <p className="text-xs text-muted-foreground">
              Consent is asked once per visit and never remembered.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <TranscribeRunButton onClick={() => void run()} running={running} disabled={!file || !consent} />
        <span className="text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
        {file && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clearAll}
            aria-label="Clear all: remove the audio and the transcript from this tab"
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
          data-testid="transcribe-result"
        >
          <h3 className="font-display text-sm font-semibold">Transcript</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Plain text as the model heard it — no timestamps, no speaker labels. Read it once before you trust it.
          </p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{result.text}</p>
          <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
            <Button type="button" variant="outline" size="sm" onClick={() => void copy()} data-testid="transcribe-copy">
              {copied ? (
                <Check className="size-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={download} data-testid="transcribe-download">
              <Download className="size-3.5" aria-hidden="true" /> Download .txt
            </Button>
          </div>
          <AiModelLine model={meta?.model} provider={meta?.provider} />
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="The audio bytes go to the AI gateway for this one run; nothing is stored — not on the server, not in this browser. There is no localStorage key at all on this page: the audio and the transcript clear on reload, and the consent checkbox is asked again on every visit." />
    </div>
  )
}
