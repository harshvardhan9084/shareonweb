'use client'

// Audio Normalizer — bring a recording to one even loudness with ffmpeg's
// loudnorm filter, entirely in this tab. The proof is measured, not claimed:
// before the run the source is decoded and measured (RMS level and peak
// level in dBFS), after the run the export is measured the same way, and the
// before/after table shows what actually moved. The honest unit note is on
// the page: these are dBFS measurements of the real bytes, NOT LUFS readings
// — loudnorm is the thing that aims at the LUFS target. Nothing uploads.

import { useRef, useState, type ReactNode } from 'react'
import { Loader2, Music, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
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

type Target = -16 | -14 | -23
type NormFormat = 'm4a' | 'mp3' | 'wav'

interface NormSettings {
  target: Target
  format: NormFormat
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: NormSettings = {
  target: -16,
  format: 'mp3',
}

const TARGETS = [
  {
    value: -16,
    label: '\u221216 LUFS',
    hint: 'Podcast: the loudness most podcast apps ask for.',
  },
  {
    value: -14,
    label: '\u221214 LUFS',
    hint: 'Streaming: what Spotify and YouTube aim for on music and video.',
  },
  {
    value: -23,
    label: '\u221223 LUFS',
    hint: 'Broadcast: the EBU R128 standard for TV in much of Europe.',
  },
] as const

const FORMAT_LABEL: Record<NormFormat, string> = {
  m4a: 'M4A (AAC 256 kbps)',
  mp3: 'MP3 (320 kbps)',
  wav: 'WAV (PCM 16-bit)',
}

// Exactly what this tool truly opens — mirrors the registry's `accepts`.
const ACCEPT = '.mp3,.m4a,.wav,.aac,.ogg,.flac,.webm'

function baseName(file: File): string {
  const stem = file.name.replace(/\.[^.]+$/, '')
  return stem || 'audio'
}

/** RMS and peak, in dBFS relative to full scale, across every channel.
 *  Digital silence has no decibels — it reads as -Infinity and the UI says
 *  "silence" instead of printing a fake number. */
function measureLevels(buf: AudioBuffer): { rms: number; peak: number } {
  let sumSq = 0
  let peak = 0
  let total = 0
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const ch = buf.getChannelData(c)
    for (let i = 0; i < ch.length; i++) {
      const v = ch[i]
      sumSq += v * v
      const a = v < 0 ? -v : v
      if (a > peak) peak = a
    }
    total += ch.length
  }
  const rms = total > 0 ? Math.sqrt(sumSq / total) : 0
  return {
    rms: rms > 0 ? 20 * Math.log10(rms) : Number.NEGATIVE_INFINITY,
    peak: peak > 0 ? 20 * Math.log10(peak) : Number.NEGATIVE_INFINITY,
  }
}

function dbLabel(db: number): string {
  if (!Number.isFinite(db)) return 'silence'
  return `${db.toFixed(1)} dBFS`
}

interface Proof {
  before: { rms: number; peak: number }
  after: { rms: number; peak: number } | null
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
    <p role="status" className="text-xs text-muted-foreground" data-testid="audio-normalizer-engine-status">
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
    <div role="status" data-testid="audio-normalizer-progress">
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
      data-testid="audio-normalizer-error"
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

export function AudioNormalizerTool() {
  // target + format, persisted in this browser
  // (sow-audio-normalizer-settings-v1) and restored on mount. The audio file
  // itself is never persisted.
  const [settings, set] = useToolSettings('audio-normalizer', DEFAULTS)
  const { target, format } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [proof, setProof] = useState<Proof | null>(null)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Run id: discard stale measurements if a run was superseded mid-flight.
  const runIdRef = useRef(0)

  function acceptFile(next: File | null) {
    runIdRef.current++
    setFile(next)
    setProof(null)
    setResult(null)
    setError('')
    setNotice('')
  }

  async function run() {
    if (!file || busy) return
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setProof(null)
      setError(`That audio is ${formatBytes(file.size)}: ${MAX_INPUT_LINE}`)
      return
    }
    const runId = ++runIdRef.current
    setError('')
    setResult(null)
    setProof(null)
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

      // Real proof, real bytes: decode the source and measure it before the
      // encode, then measure the export the same way afterwards.
      const before = measureLevels(await decodeAudio(file))
      if (runIdRef.current !== runId) return
      setProof({ before, after: null })

      const input = inputName(file)
      const output = `output.${format}`
      const mime = format === 'mp3' ? 'audio/mpeg' : format === 'm4a' ? 'audio/mp4' : 'audio/wav'
      const codec =
        format === 'mp3'
          ? ['-c:a', 'libmp3lame', '-b:a', '320k']
          : format === 'm4a'
            ? ['-c:a', 'aac', '-b:a', '256k']
            : ['-c:a', 'pcm_s16le']
      const args = ['-i', input, '-af', `loudnorm=I=${target}:TP=-1.5:LRA=11`, ...codec, output]

      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime,
        onProgress: (p) => setProgress(p),
      })

      let after: { rms: number; peak: number } | null = null
      try {
        after = measureLevels(await decodeAudio(await res.blob.arrayBuffer()))
      } catch {
        after = null // measured honestly below; the file itself is still ready
      }
      if (runIdRef.current !== runId) return
      setProof({ before, after })
      setResult({
        blob: res.blob,
        filename: `${baseName(file)}-normalized.${format}`,
        note: `${FORMAT_LABEL[format]}: loudnorm targeted ${target} LUFS with a \u22121.5 dBTP ceiling (LRA 11). Listen before you download.`,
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

  const targetHint = TARGETS.find((t) => t.value === target)?.hint ?? ''

  return (
    <div className="flex flex-col gap-4" data-testid="audio-normalizer-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleAudioButton onSample={(f) => acceptFile(f)} testId="audio-normalizer-sample" />
        <EngineLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept={ACCEPT}
          multiple={false}
          title="Drop an audio file to level out"
          hint="MP3, M4A, WAV, AAC, OGG, FLAC or WebM. The file stays on this device"
        />

        {/* The proof surface: the real decoded input, before anything runs */}
        <AudioPreview file={file} testId="audio-normalizer-preview" />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            {/* Pill groups have no single native control to htmlFor — the
                Label's id is wired to the group via aria-labelledby. */}
            <Label id="audio-normalizer-target-label">Target loudness</Label>
            <PillGroup labelledby="audio-normalizer-target-label" label="Target loudness">
              {TARGETS.map((t) => (
                <ChoicePill
                  key={t.value}
                  active={target === t.value}
                  onClick={() => set({ target: t.value })}
                  testId={`audio-normalizer-target-${Math.abs(t.value)}`}
                >
                  {t.label}
                </ChoicePill>
              ))}
            </PillGroup>
            <p className="mt-1.5 text-xs text-muted-foreground">{targetHint}</p>
          </div>

          <div>
            <Label id="audio-normalizer-format-label">Export format</Label>
            <PillGroup labelledby="audio-normalizer-format-label" label="Export format">
              {(['m4a', 'mp3', 'wav'] as NormFormat[]).map((f) => (
                <ChoicePill
                  key={f}
                  active={format === f}
                  onClick={() => set({ format: f })}
                  testId={`audio-normalizer-format-${f}`}
                >
                  {FORMAT_LABEL[f]}
                </ChoicePill>
              ))}
            </PillGroup>
            <p className="mt-1.5 text-xs text-muted-foreground">
              One-pass loudnorm measures and corrects integrated loudness in a single run.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void run()}
            disabled={!file || busy}
            data-testid="audio-normalizer-run"
            className="min-h-[44px]"
          >
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Normalizing…' : 'Normalize'}
          </Button>
          {busy && (
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => cancelFfmpeg()}
              data-testid="audio-normalizer-cancel"
            >
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              {FORMAT_LABEL[format]}: the same bytes, re-leveled to {target} LUFS on your own CPU.
            </p>
          )}
        </div>
      </div>

      {busy && <ProgressLine progress={progress} label="Normalizing" />}
      {notice && (
        <p
          role="status"
          className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
          data-testid="audio-normalizer-notice"
        >
          {notice}
        </p>
      )}
      {error && <AlertLine message={error} />}
      {proof && (
        <div
          role="status"
          className="rounded-xl border bg-card p-4 shadow-sm"
          data-testid="audio-normalizer-proof"
        >
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th scope="col" className="py-1.5 pr-4 font-medium">Measured from your bytes</th>
                <th scope="col" className="py-1.5 pr-4 font-medium">Before</th>
                <th scope="col" className="py-1.5 font-medium">After</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t">
                <th scope="row" className="py-1.5 pr-4 text-left font-medium" data-testid="audio-normalizer-proof-rms">
                  RMS level
                </th>
                <td className="py-1.5 pr-4 font-mono text-xs" data-testid="audio-normalizer-proof-rms-before">
                  {dbLabel(proof.before.rms)}
                </td>
                <td className="py-1.5 font-mono text-xs" data-testid="audio-normalizer-proof-rms-after">
                  {proof.after ? dbLabel(proof.after.rms) : '\u2026'}
                </td>
              </tr>
              <tr className="border-t">
                <th scope="row" className="py-1.5 pr-4 text-left font-medium" data-testid="audio-normalizer-proof-peak">
                  Peak level
                </th>
                <td className="py-1.5 pr-4 font-mono text-xs" data-testid="audio-normalizer-proof-peak-before">
                  {dbLabel(proof.before.peak)}
                </td>
                <td className="py-1.5 font-mono text-xs" data-testid="audio-normalizer-proof-peak-after">
                  {proof.after ? dbLabel(proof.after.peak) : '\u2026'}
                </td>
              </tr>
            </tbody>
          </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            RMS and peak are decibels relative to full scale (dBFS), measured from the decoded bytes of your
            actual file and export, not LUFS readings. loudnorm aims at the LUFS target; these numbers show
            the real direction and size of the change.
            {!proof.after && busy ? ' Measuring the export…' : ''}
            {proof.after === null && !busy ? ' The export could not be decoded for measurement here.' : ''}
          </p>
        </div>
      )}
      {result && (
        <AudioResult
          blob={result.blob}
          filename={result.filename}
          sourceBytes={file?.size}
          note={result.note}
          testId="audio-normalizer-result"
        />
      )}

      <PrivacyStrip detail="Normalizing and encoding run on your CPU in this tab via ffmpeg.wasm. The audio never uploads. Only the loudness target and format are stored (sow-audio-normalizer-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default AudioNormalizerTool
