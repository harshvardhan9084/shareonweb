'use client'

// Fade In/Out — soften the ends of an audio clip, entirely in this tab. The
// pillar-2 proof, applied to curves: the fade envelope is drawn as a filled
// shape OVER the real decoded waveform on the real timeline, live, before
// anything encodes — the rise and fall you see is the shape the encoder
// applies. The durations and curve go straight into ffmpeg's afade filter
// (tri / log / exp / qsin) on the user's CPU; nothing uploads.

import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Loader2, Music, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import {
  AudioPreview,
  AudioResult,
  SampleAudioButton,
  decodeAudio,
} from '@/components/instant/audio-kit'
import {
  MAX_INPUT_BYTES,
  MAX_INPUT_LINE,
  cancelFfmpeg,
  consumeCancelled,
  getEngine,
  inputName,
  runFfmpeg,
  type EngineStatus,
} from '@/lib/ffmpeg-client'

type Curve = 'tri' | 'log' | 'exp' | 'qsin'
type FadeFormat = 'wav' | 'mp3'

interface FadeSettings {
  fadeInSec: number
  fadeOutSec: number
  curve: Curve
  format: FadeFormat
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: FadeSettings = {
  fadeInSec: 2,
  fadeOutSec: 3,
  curve: 'qsin',
  format: 'mp3',
}

const CURVES: readonly Curve[] = ['tri', 'log', 'exp', 'qsin']

const CURVE_LABEL: Record<Curve, string> = {
  tri: 'Linear',
  log: 'Logarithmic',
  exp: 'Exponential',
  qsin: 'Quarter-sine',
}

// Plain-language descriptions of the drawn shapes — honest about which way
// each curve moves, matching the overlay the visitor actually sees.
const CURVE_HINT: Record<Curve, string> = {
  tri: 'Linear: an even, straight ramp.',
  log: 'Logarithmic: rises quickly, then eases off.',
  exp: 'Exponential: starts slow, then catches up.',
  qsin: 'Quarter-sine: a smooth quarter wave, gentlest at the ends.',
}

const FORMAT_LABEL: Record<FadeFormat, string> = {
  mp3: 'MP3 (320 kbps)',
  wav: 'WAV (PCM 16-bit)',
}

// Exactly what this tool truly opens — mirrors the registry's `accepts`.
const ACCEPT = '.mp3,.m4a,.wav,.aac,.ogg,.flac,.webm'

function baseName(file: File): string {
  const stem = file.name.replace(/\.[^.]+$/, '')
  return stem || 'audio'
}

/** The closed-form shapes used for the DRAWN envelope, matching ffmpeg's
 *  afade curve families: tri is exact (linear), qsin is exact (sin(u·pi/2)),
 *  and log / exp use the standard log-taper and exponential-attack closed
 *  forms of those families — mirror images about the diagonal (K = e^4).
 *  Fade-out mirrors the in-curve (gain = 1 - curve(u)) so the pair reads
 *  symmetric, the way an in/out fade pair should. */
function curveGain(curve: Curve, u: number): number {
  const K = Math.exp(4)
  switch (curve) {
    case 'tri':
      return u
    case 'qsin':
      return Math.sin((Math.PI / 2) * u)
    case 'log':
      return Math.log1p((K - 1) * u) / Math.log(K)
    case 'exp':
      return (Math.pow(K, u) - 1) / (K - 1)
  }
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

/* ------------------------------ engine lines ------------------------------ */
// The audio family renders its own small honest lines (never the video kit's).

function EngineLine({ status, busy }: { status: EngineStatus; busy: boolean }) {
  const line: Record<EngineStatus, string> = {
    idle: 'Engine not loaded yet. It fetches once (~32 MB), then comes from this device.',
    loading: 'Loading the ffmpeg engine…',
    ready: 'Engine ready. Processing happens entirely in this tab.',
    working: 'Working…',
    error: 'Engine failed to load.',
  }
  return (
    <p role="status" className="text-xs text-muted-foreground" data-testid="audio-fade-engine-status">
      {status === 'loading' || busy ? (
        <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Music className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
      )}
      {line[busy ? 'working' : status]}
    </p>
  )
}

function ProgressLine({ progress, label }: { progress: number; label: string }) {
  return (
    <div role="status" data-testid="audio-fade-progress">
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full w-full origin-left bg-primary transition-transform duration-200 motion-reduce:transition-none"
          style={{ transform: `scaleX(${Math.min(Math.max(progress, 0), 1)})` }}
        />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {Math.round(progress * 100)}%; single-threaded on your CPU, so long files take real time.
      </p>
      <span className="sr-only">{label}</span>
    </div>
  )
}

function AlertLine({ message }: { message: string }) {
  return (
    <p
      role="alert"
      data-testid="audio-fade-error"
      className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
    >
      {message}
    </p>
  )
}

/* ------------------------------ choice pills ------------------------------- */

function PillGroup({ labelledby, label, children }: { labelledby?: string; label: string; children: ReactNode }) {
  return (
    <div
      className="mt-2 flex w-fit flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1"
      role="group"
      aria-label={labelledby ? undefined : label}
      aria-labelledby={labelledby}
    >
      {children}
    </div>
  )
}

function ChoicePill({
  active,
  onClick,
  children,
  testId,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  testId: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      data-testid={testId}
      className={
        active
          ? 'min-h-[44px] rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground'
          : 'min-h-[44px] rounded-full px-4 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
      }
    >
      {children}
    </button>
  )
}

/* --------------------------------- tool ----------------------------------- */

export function AudioFadeTool() {
  // durations + curve + format, persisted in this browser
  // (sow-audio-fade-settings-v1) and restored on mount. The audio file
  // itself is never persisted.
  const [settings, set] = useToolSettings('audio-fade', DEFAULTS)
  const { fadeInSec, fadeOutSec, curve, format } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const runIdRef = useRef(0)

  function acceptFile(next: File | null) {
    runIdRef.current++
    setFile(next)
    setResult(null)
    setError('')
    setNotice('')
  }

  /** The live proof: a filled polygon under the waveform, mapped across the
   *  file's real timeline (0 … duration). Redrawn whenever the durations or
   *  curve change, before any encode runs. */
  const drawEnvelope = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, dur: number) => {
      if (dur <= 0 || w <= 0 || h <= 0) return
      const di = Math.min(fadeInSec, dur)
      const dOut = Math.min(fadeOutSec, dur)
      if (di <= 0 && dOut <= 0) return
      const cs = getComputedStyle(ctx.canvas)
      const primary = cs.getPropertyValue('--primary').trim() || '#0f766e'
      const top = h * 0.1
      const env = (t: number): number => {
        let g = 1
        if (di > 0 && t < di) g = curveGain(curve, t / di)
        const outStart = dur - dOut
        if (dOut > 0 && t > outStart) g = Math.min(g, 1 - curveGain(curve, (t - outStart) / dOut))
        return Math.max(0, Math.min(1, g))
      }
      const steps = Math.max(96, Math.min(720, Math.round(w)))
      const trace = () => {
        ctx.beginPath()
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * dur
          ctx.lineTo((t / dur) * w, h - (h - top) * env(t))
        }
      }
      // Filled body under the envelope.
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * dur
        ctx.lineTo((t / dur) * w, h - (h - top) * env(t))
      }
      ctx.lineTo(w, h)
      ctx.closePath()
      ctx.fillStyle = primary
      ctx.globalAlpha = 0.2
      ctx.fill()
      // A slightly stronger line along the envelope itself.
      trace()
      ctx.strokeStyle = primary
      ctx.globalAlpha = 0.55
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.globalAlpha = 1
    },
    [fadeInSec, fadeOutSec, curve],
  )

  async function run() {
    if (!file || busy) return
    if (fadeInSec <= 0 && fadeOutSec <= 0) {
      setError('Set a fade-in or fade-out length above zero first.')
      return
    }
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`That audio is ${formatBytes(file.size)}: ${MAX_INPUT_LINE}`)
      return
    }
    const runId = ++runIdRef.current
    setError('')
    setResult(null)
    setNotice('')
    setBusy(true)
    setProgress(0)
    setEngineStatus('loading')
    try {
      try {
        await getEngine()
      } catch (e) {
        setEngineStatus('error')
        const msg = e instanceof Error ? e.message : 'engine failed to load'
        setError(`${msg}}. Reload the page and try again; the engine loads once, then comes from cache.`)
        return
      }
      setEngineStatus('ready')

      // The fade timeline is the file's real timeline: decode for the exact
      // duration the waveform has been showing all along.
      const src = await decodeAudio(file)
      if (runIdRef.current !== runId) return
      const dur = src.duration
      const di = Math.min(fadeInSec, dur)
      const dOut = Math.min(fadeOutSec, dur)
      const clamped = di !== fadeInSec || dOut !== fadeOutSec

      const parts: string[] = []
      if (di > 0) parts.push(`afade=t=in:st=0:d=${di.toFixed(3)}:curve=${curve}`)
      if (dOut > 0) parts.push(`afade=t=out:st=${Math.max(0, dur - dOut).toFixed(3)}:d=${dOut.toFixed(3)}:curve=${curve}`)

      const input = inputName(file)
      const output = `output.${format}`
      const mime = format === 'mp3' ? 'audio/mpeg' : 'audio/wav'
      const codec = format === 'mp3' ? ['-c:a', 'libmp3lame', '-b:a', '320k'] : ['-c:a', 'pcm_s16le']
      const args = ['-i', input, '-af', parts.join(','), ...codec, output]

      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime,
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: `${baseName(file)}-faded.${format}`,
        note: `${FORMAT_LABEL[format]}: fade-in ${di.toFixed(1)} s, fade-out ${dOut.toFixed(1)} s, ${CURVE_LABEL[curve].toLowerCase()} curve${clamped ? ' (trimmed to fit the clip)' : ''}. Listen before you download.`,
      })
    } catch (e) {
      if (consumeCancelled()) {
        setEngineStatus('idle')
        setNotice('Canceled. The engine reloads on the next run.')
      } else {
        setError(e instanceof Error ? e.message : 'processing failed')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4" data-testid="audio-fade-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleAudioButton onSample={(f) => acceptFile(f)} testId="audio-fade-sample" />
        <EngineLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept={ACCEPT}
          multiple={false}
          title="Drop an audio file to fade"
          hint="MP3, M4A, WAV, AAC, OGG, FLAC or WebM. The file stays on this device"
        />

        {/* The proof: the real waveform with the fade envelope drawn over it */}
        <AudioPreview file={file} overlay={drawEnvelope} testId="audio-fade-preview" />
        <p className="text-xs text-muted-foreground" data-testid="audio-fade-envelope-note">
          The shaded envelope is drawn over the real waveform on the real timeline; that shape is what the
          encoder applies.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-3">
            {/* Radix sliders expose the thumb with role="slider"; the visible
                Label is wired by id, and the thumb carries its own aria-label. */}
            <Label htmlFor="audio-fade-in">Fade-in length: {fadeInSec.toFixed(1)} s</Label>
            <Slider
              id="audio-fade-in"
              value={[fadeInSec]}
              min={0}
              max={10}
              step={0.1}
              onValueChange={(v) => set({ fadeInSec: v[0] ?? 0 })}
              aria-label="Fade-in length in seconds"
              aria-valuetext={`${fadeInSec.toFixed(1)} seconds`}
              data-testid="audio-fade-in"
            />
            <Label htmlFor="audio-fade-out">Fade-out length: {fadeOutSec.toFixed(1)} s</Label>
            <Slider
              id="audio-fade-out"
              value={[fadeOutSec]}
              min={0}
              max={10}
              step={0.1}
              onValueChange={(v) => set({ fadeOutSec: v[0] ?? 0 })}
              aria-label="Fade-out length in seconds"
              aria-valuetext={`${fadeOutSec.toFixed(1)} seconds`}
              data-testid="audio-fade-out"
            />
          </div>

          <div>
            {/* Pill groups have no single native control to htmlFor — the
                Label's id is wired to the group via aria-labelledby. */}
            <Label id="audio-fade-curve-label">Curve</Label>
            <PillGroup labelledby="audio-fade-curve-label" label="Fade curve">
              {CURVES.map((c) => (
                <ChoicePill
                  key={c}
                  active={curve === c}
                  onClick={() => set({ curve: c })}
                  testId={`audio-fade-curve-${c}`}
                >
                  {CURVE_LABEL[c]}
                </ChoicePill>
              ))}
            </PillGroup>
            <p className="mt-1.5 text-xs text-muted-foreground">{CURVE_HINT[curve]}</p>
          </div>

          <div>
            <Label id="audio-fade-format-label">Export format</Label>
            <PillGroup labelledby="audio-fade-format-label" label="Export format">
              {(['wav', 'mp3'] as FadeFormat[]).map((f) => (
                <ChoicePill
                  key={f}
                  active={format === f}
                  onClick={() => set({ format: f })}
                  testId={`audio-fade-format-${f}`}
                >
                  {FORMAT_LABEL[f]}
                </ChoicePill>
              ))}
            </PillGroup>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Fades longer than the clip are trimmed to fit its real duration.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void run()}
            disabled={!file || busy}
            data-testid="audio-fade-run"
            className="min-h-[44px]"
          >
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Fading…' : 'Apply fades'}
          </Button>
          {busy && (
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => cancelFfmpeg()}
              data-testid="audio-fade-cancel"
            >
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              {CURVE_LABEL[curve]} fades of {fadeInSec.toFixed(1)} s and {fadeOutSec.toFixed(1)} s, applied by
              ffmpeg's afade on your own CPU.
            </p>
          )}
        </div>
      </div>

      {busy && <ProgressLine progress={progress} label="Applying fades" />}
      {notice && (
        <p
          role="status"
          className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
          data-testid="audio-fade-notice"
        >
          {notice}
        </p>
      )}
      {error && <AlertLine message={error} />}
      {result && (
        <AudioResult
          blob={result.blob}
          filename={result.filename}
          sourceBytes={file?.size}
          note={result.note}
          testId="audio-fade-result"
        />
      )}

      <PrivacyStrip detail="Decoding and the fade encode run on your CPU in this tab via ffmpeg.wasm. The audio never uploads. Only the fade lengths, curve and format are stored (sow-audio-fade-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default AudioFadeTool
