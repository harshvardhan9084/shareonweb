'use client'

// Voice Changer — shift a voice −12..+12 semitones, entirely in this tab.
// Presets: Deep (−6), Monster (−10), Chipmunk (+8), Squeaky (+12), plus a
// custom slider. The export is tempo-compensated: asetrate plays the samples
// at sr·p (pitch AND speed move), aresample puts the stream back at the
// original rate, and atempo=1/p stretches time back so the duration is
// unchanged. The in-tab preview is the honest, approximate kind: an
// AudioBufferSourceNode at playbackRate = p moves pitch and speed together —
// the page says exactly that, never auto-plays, and stops on file change,
// pitch change and unmount. Encoding runs on ffmpeg.wasm on the user's CPU.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Loader2, Music, Play, Square, Zap } from 'lucide-react'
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
  getAudioContext,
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

type VoiceFormat = 'wav' | 'mp3'

interface VoiceSettings {
  semitones: number
  format: VoiceFormat
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: VoiceSettings = {
  semitones: 0,
  format: 'wav',
}

const PRESETS = [
  { name: 'Deep', st: -6 },
  { name: 'Monster', st: -10 },
  { name: 'Chipmunk', st: 8 },
  { name: 'Squeaky', st: 12 },
] as const

const FORMAT_LABEL: Record<VoiceFormat, string> = {
  mp3: 'MP3 (320 kbps)',
  wav: 'WAV (PCM 16-bit)',
}

// Exactly what this tool truly opens — mirrors the registry's `accepts`.
const ACCEPT = '.mp3,.m4a,.wav,.aac,.ogg,.flac,.webm'

function baseName(file: File): string {
  const stem = file.name.replace(/\.[^.]+$/, '')
  return stem || 'audio'
}

/** −12 → "−12", 8 → "+8" — proper minus sign in copy, plus for positives. */
function stLabel(st: number): string {
  if (st > 0) return `+${st}`
  return `${st}`.replace('-', '\u2212')
}

/** p = 2^(st/12) — the equal-temperament semitone ratio: twelve semitones
 *  double the frequency, one semitone multiplies it by the twelfth root of 2. */
function semitoneRatio(st: number): number {
  return Math.pow(2, st / 12)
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
    idle: 'Engine not loaded yet; it fetches once (~32 MB), then comes from this device.',
    loading: 'Loading the ffmpeg engine…',
    ready: 'Engine ready. Processing happens entirely in this tab.',
    working: 'Working…',
    error: 'Engine failed to load.',
  }
  return (
    <p role="status" className="text-xs text-muted-foreground" data-testid="voice-changer-engine-status">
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
    <div role="status" data-testid="voice-changer-progress">
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full w-full origin-left bg-primary transition-transform duration-200 motion-reduce:transition-none"
          style={{ transform: `scaleX(${Math.min(Math.max(progress, 0), 1)})` }}
        />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {Math.round(progress * 100)}%. Single-threaded on your CPU, so long files take real time.
      </p>
      <span className="sr-only">{label}</span>
    </div>
  )
}

function AlertLine({ message }: { message: string }) {
  return (
    <p
      role="alert"
      data-testid="voice-changer-error"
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

export function VoiceChangerTool() {
  // semitones + format, persisted in this browser
  // (sow-voice-changer-settings-v1) and restored on mount. The audio file
  // itself is never persisted.
  const [settings, set] = useToolSettings('voice-changer', DEFAULTS)
  const { semitones, format } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [previewing, setPreviewing] = useState(false)
  const [previewError, setPreviewError] = useState('')

  const fileRef = useRef<File | null>(null)
  const bufferRef = useRef<AudioBuffer | null>(null)
  const nodeRef = useRef<AudioBufferSourceNode | null>(null)
  // Run id for the preview path: a stale decode or a just-stopped node's
  // onended must never flip the preview state of a newer start.
  const previewRunRef = useRef(0)
  const runIdRef = useRef(0)

  /** Stop the preview node without touching state — safe from cleanups. */
  const hardStop = useCallback(() => {
    const node = nodeRef.current
    nodeRef.current = null
    if (node) {
      try {
        node.stop()
      } catch {
        // already stopped — stopping twice throws InvalidStateError
      }
    }
  }, [])

  // Stop the preview when the file or the pitch changes, and on unmount.
  // No setState here: the stopped node's onended handler owns that
  // transition, guarded by the run id.
  useEffect(() => {
    return () => hardStop()
  }, [file, semitones, hardStop])

  function acceptFile(next: File | null) {
    previewRunRef.current++ // invalidate any in-flight preview decode
    hardStop()
    setPreviewing(false)
    bufferRef.current = null
    fileRef.current = next
    setFile(next)
    setResult(null)
    setError('')
    setNotice('')
    setPreviewError('')
  }

  async function startPreview() {
    const f = fileRef.current
    if (!f || previewing) return
    setPreviewError('')
    const run = ++previewRunRef.current
    try {
      const ctx = getAudioContext()
      let buf = bufferRef.current
      if (!buf) {
        buf = await decodeAudio(f)
        if (previewRunRef.current !== run || fileRef.current !== f) return // stale
        bufferRef.current = buf
      }
      hardStop() // old node's onended is guarded by the run id
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.playbackRate.value = semitoneRatio(semitones)
      src.onended = () => {
        if (previewRunRef.current === run) setPreviewing(false)
      }
      src.connect(ctx.destination)
      src.start()
      nodeRef.current = src
      setPreviewing(true)
    } catch {
      if (previewRunRef.current === run) {
        setPreviewError(
          'This browser could not decode this file for the preview; the export may still work.',
        )
      }
    }
  }

  function stopPreview() {
    previewRunRef.current++
    hardStop()
    setPreviewing(false)
  }

  async function run() {
    if (!file || busy) return
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`That audio is ${formatBytes(file.size)}; ${MAX_INPUT_LINE}`)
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
        setError(`${msg}. Reload the page and try again. The engine loads once, then comes from cache.`)
        return
      }
      setEngineStatus('ready')

      // Decode for the real sample rate the asetrate math needs.
      const src = await decodeAudio(file)
      if (runIdRef.current !== runId) return
      const sr = src.sampleRate
      const p = semitoneRatio(semitones)

      // Tempo-compensated pitch shift:
      //   asetrate = sr*p  — plays the samples as if the rate were higher
      //                      (pitch and speed shift together)
      //   aresample = sr   — puts the stream back at the original rate
      //   atempo = 1/p     — stretches time back so duration is unchanged
      // atempo's supported range is 0.5..2.0, exactly the ±12-semitone span.
      const input = inputName(file)
      const output = `output.${format}`
      const mime = format === 'mp3' ? 'audio/mpeg' : 'audio/wav'
      const codec = format === 'mp3' ? ['-c:a', 'libmp3lame', '-b:a', '320k'] : ['-c:a', 'pcm_s16le']
      const args = [
        '-i',
        input,
        '-af',
        `asetrate=${Math.round(sr * p)},aresample=${sr},atempo=${(1 / p).toFixed(6)}`,
        ...codec,
        output,
      ]

      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime,
        onProgress: (pp) => setProgress(pp),
      })
      setResult({
        blob: res.blob,
        filename: `${baseName(file)}-pitched.${format}`,
        note: `${FORMAT_LABEL[format]}: ${stLabel(semitones)} semitones (ratio \u00d7${p.toFixed(3)}), tempo-compensated so the duration is unchanged. Listen before you download.`,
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

  const p = semitoneRatio(semitones)

  return (
    <div className="flex flex-col gap-4" data-testid="voice-changer-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleAudioButton onSample={(f) => acceptFile(f)} testId="voice-changer-sample" />
        <EngineLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept={ACCEPT}
          multiple={false}
          title="Drop an audio file to shift"
          hint="MP3, M4A, WAV, AAC, OGG, FLAC or WebM; the file stays on this device"
        />

        {/* The proof: the real decoded input, before anything runs */}
        <AudioPreview file={file} testId="voice-changer-preview" />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            {/* Pill groups have no single native control to htmlFor — the
                Label's id is wired to the group via aria-labelledby. */}
            <Label id="voice-changer-presets-label">Presets</Label>
            <PillGroup labelledby="voice-changer-presets-label" label="Pitch presets">
              {PRESETS.map((preset) => (
                <ChoicePill
                  key={preset.name}
                  active={semitones === preset.st}
                  onClick={() => set({ semitones: preset.st })}
                  testId={`voice-changer-preset-${preset.name.toLowerCase()}`}
                >
                  {preset.name} ({stLabel(preset.st)})
                </ChoicePill>
              ))}
            </PillGroup>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {semitones === 0
                ? 'Zero semitones re-encodes without shifting; pick a preset or move the slider.'
                : `Ratio \u00d7${p.toFixed(3)}. The export compensates tempo (\u00d7${(1 / p).toFixed(3)}) so the duration stays put.`}
            </p>
          </div>

          <div>
            {/* Radix slider: the visible Label is wired by id, and the thumb
                carries its own aria-label. */}
            <Label htmlFor="voice-changer-semitones">
              Pitch shift: {stLabel(semitones)} semitones
            </Label>
            <Slider
              id="voice-changer-semitones"
              className="mt-4"
              value={[semitones]}
              min={-12}
              max={12}
              step={1}
              onValueChange={(v) => set({ semitones: v[0] ?? 0 })}
              aria-label="Pitch shift in semitones"
              aria-valuetext={`${stLabel(semitones)} semitones`}
              data-testid="voice-changer-semitones"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Twelve semitones is one octave. The shift is tempo-compensated: asetrate retunes, atempo
              stretches time back.
            </p>
          </div>

          <div>
            <Label id="voice-changer-format-label">Export format</Label>
            <PillGroup labelledby="voice-changer-format-label" label="Export format">
              {(['wav', 'mp3'] as VoiceFormat[]).map((f) => (
                <ChoicePill
                  key={f}
                  active={format === f}
                  onClick={() => set({ format: f })}
                  testId={`voice-changer-format-${f}`}
                >
                  {FORMAT_LABEL[f]}
                </ChoicePill>
              ))}
            </PillGroup>
          </div>
        </div>

        {file && (
          <div className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-4">
            <div className="flex flex-wrap items-center gap-3">
              {!previewing ? (
                <Button
                  variant="outline"
                  className="min-h-[44px]"
                  onClick={() => void startPreview()}
                  data-testid="voice-changer-preview-start"
                >
                  <Play className="mr-1 h-4 w-4" aria-hidden="true" /> Start preview
                </Button>
              ) : (
                <Button
                  variant="outline"
                  className="min-h-[44px]"
                  onClick={stopPreview}
                  data-testid="voice-changer-preview-stop"
                >
                  <Square className="mr-1 h-4 w-4" aria-hidden="true" /> Stop preview
                </Button>
              )}
              <p className="text-xs text-muted-foreground" data-testid="voice-changer-preview-note">
                Approximate in-tab preview. Plays the samples at the shifted rate, so pitch and speed both
                move. The exported file is the exact shifted audio and keeps the original duration.
              </p>
            </div>
            {previewError && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                data-testid="voice-changer-preview-error"
              >
                {previewError}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void run()}
            disabled={!file || busy}
            data-testid="voice-changer-run"
            className="min-h-[44px]"
          >
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Shifting…' : 'Shift pitch'}
          </Button>
          {busy && (
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => cancelFfmpeg()}
              data-testid="voice-changer-cancel"
            >
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              {FORMAT_LABEL[format]} at {stLabel(semitones)} semitones, encoded on your own CPU.
            </p>
          )}
        </div>
      </div>

      {busy && <ProgressLine progress={progress} label="Shifting pitch" />}
      {notice && (
        <p
          role="status"
          className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
          data-testid="voice-changer-notice"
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
          testId="voice-changer-result"
        />
      )}

      <PrivacyStrip detail="Decoding, previewing and encoding run on your CPU in this tab via Web Audio and ffmpeg.wasm; the audio never uploads. Only the semitone choice and format are stored (sow-voice-changer-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VoiceChangerTool
