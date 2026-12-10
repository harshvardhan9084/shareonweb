'use client'

// TTS File Export — the audio family's one gateway-backed tool: your words go
// to the AI gateway (/api/ai/tts-file) for a single run and come back as
// base64 WAV chunks, which THIS tab decodes and stitches into one file with
// the audio kit's WAV encoder. It is the honest opposite of the on-device
// TTS reader (tts-tool): that one plays through the browser's speechSynthesis
// and produces nothing; this one produces a real .wav file because the text
// travels. The register follows alt-text exactly — not on-device, says so
// everywhere, nothing stored. The client fetch mirrors callAiTask()'s shape:
// same headers, same AiCallError kinds, the gateway's error string rendered
// verbatim, and the same local day-meter bump the shared AiMeter chip reads.
// The typed text is deliberately NOT persisted — only voice and speed are
// (sow-tts-export-settings-v1).

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import {
  AiErrorLine,
  AiMeter,
  AiNotice,
  AiSetupCard,
} from '@/components/instant/ai-panel'
import { AiCallError } from '@/lib/ai-usage'
import {
  audioBufferToWav,
  decodeAudio,
  formatDuration,
  getAudioContext,
  AudioResult,
} from '@/components/instant/audio-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

/* --------------------------------- settings -------------------------------- */

type TtsVoice = 'tongtong' | 'chuichui' | 'xiaochen' | 'jam' | 'kazi' | 'douji' | 'luodo'

interface TtsExportSettings {
  voice: TtsVoice
  speed: number
}

// Module-scope constant (useToolSettings doctrine). Voice and speed persist;
// the text itself NEVER does — it can be sensitive and it is the payload.
const DEFAULTS: TtsExportSettings = { voice: 'tongtong', speed: 1 }

const VOICES: Array<{ id: TtsVoice; word: string }> = [
  { id: 'tongtong', word: 'warm' },
  { id: 'chuichui', word: 'lively' },
  { id: 'xiaochen', word: 'steady' },
  { id: 'jam', word: 'British' },
  { id: 'kazi', word: 'clear' },
  { id: 'douji', word: 'flowing' },
  { id: 'luodo', word: 'expressive' },
]

// The gateway's own caps, mirrored so the page refuses before wasting a
// round trip: 4,000 characters per run, at most 4 speech chunks.
const TTS_TEXT_CAP = 4_000
const TTS_CHUNK_CHARS = 1_000
const TTS_MAX_CHUNKS = 4

/** Client mirror of the gateway's sentence-boundary chunker (same regex,
 *  same accumulation, same word-split for an over-long sentence) — it exists
 *  so the estimate shown before a run matches what the server will do. */
function splitTtsChunks(text: string): string[] {
  const sentences = text.match(/[^.!?…\n]+[.!?…]+\s*|[^.!?…\n]+$/g) ?? [text]
  const chunks: string[] = []
  let cur = ''
  for (const s of sentences) {
    if ((cur + s).length <= TTS_CHUNK_CHARS) {
      cur += s
      continue
    }
    if (cur.trim()) chunks.push(cur.trim())
    if (s.length <= TTS_CHUNK_CHARS) {
      cur = s
    } else {
      let piece = ''
      for (const w of s.split(/\s+/)) {
        if ((piece + ' ' + w).trim().length <= TTS_CHUNK_CHARS) {
          piece = (piece + ' ' + w).trim()
        } else {
          if (piece) chunks.push(piece)
          piece = w
        }
      }
      cur = piece
    }
  }
  if (cur.trim()) chunks.push(cur.trim())
  return chunks
}

/* ------------------------------- gateway call ------------------------------ */

interface TtsFileResult {
  chunks: string[]
  voice: string
  speed: number
  model: string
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

// One tts-file call — the structural twin of ai-usage.ts's callAiTask():
// same endpoint shape, same headers, same AiCallError kinds, same
// unreadable-answer handling. The honest timeout is 120s rather than the
// text tools' 90s because this task speaks up to four chunks back-to-back,
// each a network round trip of its own.
async function callTtsFile(payload: {
  text: string
  voice: string
  speed: number
}): Promise<TtsFileResult> {
  let res: Response
  try {
    res = await fetch('/api/ai/tts-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(120_000),
    })
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new AiCallError('The speech run took too long — try a shorter text.', 'error')
    }
    throw new AiCallError('Could not reach the AI service — check your connection and try again.', 'error')
  }
  let json: {
    ok?: boolean
    audio?: unknown
    voice?: unknown
    speed?: unknown
    error?: string
    meta?: { provider?: string; model?: string }
  }
  try {
    json = (await res.json()) as typeof json
  } catch {
    throw new AiCallError('The AI service answered something unreadable.', 'error')
  }
  const chunks = Array.isArray(json.audio) ? json.audio.filter((c): c is string => typeof c === 'string' && c.length > 0) : []
  if (!res.ok || !json.ok || chunks.length === 0) {
    // The gateway's error string is rendered verbatim — quota, busy, cap or
    // guard, whatever it says is what this page says.
    const retryAfter = Number(res.headers.get('Retry-After') || 0) || undefined
    if (res.status === 429) {
      throw new AiCallError(json.error || 'Rate limited — try again shortly.', 'quota', retryAfter)
    }
    if (res.status === 503) {
      throw new AiCallError(json.error || 'The speech service is not available right now.', 'unconfigured')
    }
    throw new AiCallError(json.error || 'The speech run failed.', 'error')
  }
  bumpLocalAiUsage()
  const voice = typeof json.voice === 'string' && json.voice ? json.voice : payload.voice
  return {
    chunks,
    voice,
    speed: typeof json.speed === 'number' && Number.isFinite(json.speed) ? json.speed : payload.speed,
    model: json.meta?.model ?? voice,
  }
}

/* ------------------------------- assembly --------------------------------- */

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64)
  // A plain ArrayBuffer (not a view) keeps the BlobPart types exact when the
  // chunk is wrapped into a File for decoding below.
  const buffer = new ArrayBuffer(bin.length)
  const view = new Uint8Array(buffer)
  for (let i = 0; i < bin.length; i++) view[i] = bin.charCodeAt(i)
  return buffer
}

/** Decode every WAV chunk and concatenate into ONE AudioBuffer at the
 *  chunks' sample rate. Channels are handled honestly: a mono chunk feeding
 *  a stereo run (or vice versa) is copied into every channel, so nothing is
 *  dropped or interleaved wrong. */
async function assembleAudioBuffer(chunks: string[]): Promise<AudioBuffer> {
  const parts: AudioBuffer[] = []
  for (const chunk of chunks) {
    const bytes = base64ToArrayBuffer(chunk)
    const file = new File([bytes], 'chunk.wav', { type: 'audio/wav' })
    parts.push(await decodeAudio(file))
  }
  if (parts.length === 0) throw new Error('no audio')
  const sampleRate = parts[0].sampleRate
  const channels = Math.min(2, Math.max(...parts.map((p) => p.numberOfChannels)))
  const length = Math.max(1, parts.reduce((n, p) => n + p.length, 0))
  const out = getAudioContext().createBuffer(channels, length, sampleRate)
  for (let c = 0; c < channels; c++) {
    const target = out.getChannelData(c)
    let offset = 0
    for (const p of parts) {
      target.set(p.getChannelData(Math.min(c, p.numberOfChannels - 1)), offset)
      offset += p.length
    }
  }
  return out
}

/* ------------------------------- run button -------------------------------- */

// The honest run timer — a faithful mirror of ai-panel.tsx's AiRunButton
// (start stamped in the click handler, 1s ticker cleaned up when the run
// ends or the component unmounts, "Working… Ns" while in flight). A local
// copy because the shared button takes no data-testid passthrough.
function TtsRunButton({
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
      data-testid="tts-export-run"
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
      {running ? `Working… ${elapsed}s` : 'Generate audio file'}
    </Button>
  )
}

/* ---------------------------------- tool ----------------------------------- */

interface TtsResult {
  blob: Blob
  chunks: number
  duration: number
}

export function TtsExportTool() {
  const [settings, set] = useToolSettings<TtsExportSettings>('tts-export', DEFAULTS)
  // Stored settings are merged over DEFAULTS, but a stale or hand-edited
  // value must never leak into the request body.
  const voice: TtsVoice = VOICES.some((v) => v.id === settings.voice) ? settings.voice : 'tongtong'
  const speed = Math.min(2, Math.max(0.5, settings.speed))

  // Component state, never persisted — a fresh visit starts with an empty
  // textarea on purpose: the words are the payload and can be sensitive.
  const [text, setText] = useState('')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [result, setResult] = useState<TtsResult | null>(null)
  // Provenance of the displayed audio, from the last successful run — not
  // persisted: after a reload the result simply carries no Via line.
  const [meta, setMeta] = useState<{ model: string } | null>(null)

  // The gateway measures the TRIMMED text — the counter matches that exactly.
  const charCount = text.trim().length
  const overCap = charCount > TTS_TEXT_CAP
  const tooShort = charCount < 2
  const chunkEstimate = useMemo(() => (text.trim() ? splitTtsChunks(text.trim()).length : 0), [text])
  const tooManyChunks = chunkEstimate > TTS_MAX_CHUNKS
  const ready = !tooShort && !overCap && !tooManyChunks && !running

  const run = useCallback(async () => {
    const trimmed = text.trim()
    if (trimmed.length < 2 || trimmed.length > TTS_TEXT_CAP || running) return
    if (splitTtsChunks(trimmed).length > TTS_MAX_CHUNKS) return
    setRunning(true)
    setError(null)
    setResult(null)
    setMeta(null)
    try {
      const res = await callTtsFile({ text: trimmed, voice, speed })
      const buffer = await assembleAudioBuffer(res.chunks)
      setResult({ blob: audioBufferToWav(buffer), chunks: res.chunks.length, duration: buffer.duration })
      setMeta({ model: res.model })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, voice, speed, running])

  return (
    <div>
      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>

      <div className="mt-4">
        <Label htmlFor="tts-export-text">The words to speak</Label>
        <Textarea
          id="tts-export-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="mt-1.5 min-h-[180px] text-base leading-relaxed"
          placeholder="Write or paste what the file should say — spoken as one continuous take."
          aria-label="The words to speak"
          data-testid="tts-export-text"
        />
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
          <p
            className={`text-xs ${overCap ? 'font-medium text-destructive' : 'text-muted-foreground'}`}
            data-testid="tts-export-counter"
          >
            {charCount.toLocaleString()} / {TTS_TEXT_CAP.toLocaleString()} characters (counted the
            way the gateway counts it, trimmed). Beyond the cap the gateway refuses the run with a
            413.
          </p>
          <p
            className={`text-xs ${tooManyChunks ? 'font-medium text-destructive' : 'text-muted-foreground'}`}
            data-testid="tts-export-chunks"
          >
            {chunkEstimate === 0
              ? 'The run is split at sentence boundaries into speech chunks.'
              : `≈ ${chunkEstimate} of the ${TTS_MAX_CHUNKS} speech chunks one run may take.`}
          </p>
        </div>
        {tooManyChunks && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            This text would need more than {TTS_MAX_CHUNKS} speech chunks — trim it or split it
            into two runs.
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div className="flex w-56 flex-col gap-1.5">
          <Label htmlFor="tts-export-voice">Voice pack</Label>
          <Select value={voice} onValueChange={(v) => set({ voice: v as TtsVoice })}>
            <SelectTrigger id="tts-export-voice" className="min-h-[44px]" data-testid="tts-export-voice">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VOICES.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.id} — {v.word}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="tts-export-speed">Speed</Label>
            <span className="font-mono text-xs text-muted-foreground" data-testid="tts-export-speed-value">
              {speed.toFixed(1)}×
            </span>
          </div>
          <Slider
            id="tts-export-speed"
            value={[speed]}
            onValueChange={(v) => {
              const next = v[0]
              if (typeof next === 'number' && Number.isFinite(next)) set({ speed: next })
            }}
            min={0.5}
            max={2}
            step={0.1}
            aria-label="Speech speed"
            data-testid="tts-export-speed"
          />
        </div>
        <p className="pb-2 text-xs text-muted-foreground">
          Voice and speed are remembered in this browser; the text itself never is. Quality varies
          by language — these voices are the gateway&apos;s speech packs.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <TtsRunButton onClick={() => void run()} running={running} disabled={!ready} />
        <span className="text-xs text-muted-foreground">
          One run takes the whole text — up to {TTS_TEXT_CAP.toLocaleString()} characters.
        </span>
      </div>
      {running && (
        <p role="status" data-testid="tts-export-progress" className="mt-2 text-xs text-muted-foreground">
          Each paragraph takes a few seconds — the counter on the button is real elapsed time;
          there is no percent to fake. The file assembles here when the last chunk lands.
        </p>
      )}
      <AiErrorLine error={error} />

      {result && (
        <div className="mt-4">
          <AudioResult
            blob={result.blob}
            filename={`tts-${voice}.wav`}
            note={`Generated audio, ${result.chunks} chunk${result.chunks === 1 ? '' : 's'} — decoded and assembled into one WAV in this tab, ${formatDuration(result.duration)} of speech.`}
            testId="tts-export-result"
          />
          <p className="mt-2 text-xs text-muted-foreground" data-testid="tts-export-via">
            Via {meta?.model ?? voice} — the AI gateway
          </p>
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="Your text travels to the AI gateway over an encrypted request for this one run and is not stored; the audio comes back and is assembled in this tab. Only voice and speed persist (sow-tts-export-settings-v1) — the words themselves never do." />
    </div>
  )
}
