'use client'

// Ringtone Trimmer — cut a ringtone out of any audio file, entirely in this
// tab. The audio family's proof rule, applied: the real decoded waveform is
// on screen BEFORE anything encodes, the region you drag (or a length preset
// centered on it) is exactly the region the export covers, and the result
// panel plays the exact export blob before the download button matters.
// Cutting and re-encoding run on ffmpeg.wasm on the user's CPU — files never
// leave the tab. Sample audio is synthesized here, never fetched.

import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Loader2, Music, TrendingDown, TrendingUp, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import {
  AudioPreview,
  AudioResult,
  SampleAudioButton,
  decodeAudio,
  formatDuration,
  type AudioRegion,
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

type RingtoneFormat = 'm4a' | 'mp3' | 'wav'
type PresetLen = 15 | 20 | 30 | 40
type FadeDur = 0.5 | 1 | 2

interface RingtoneSettings {
  format: RingtoneFormat
  presetLen: PresetLen
  fadeIn: boolean
  fadeInDur: FadeDur
  fadeOut: boolean
  fadeOutDur: FadeDur
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: RingtoneSettings = {
  format: 'm4a',
  presetLen: 30,
  fadeIn: false,
  fadeInDur: 1,
  fadeOut: false,
  fadeOutDur: 1,
}

const PRESET_LENS = [15, 20, 30, 40] as const
const FADE_DURS = [0.5, 1, 2] as const

const FORMAT_LABEL: Record<RingtoneFormat, string> = {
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
    <p role="status" className="text-xs text-muted-foreground" data-testid="ringtone-trimmer-engine-status">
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
    <div role="status" data-testid="ringtone-trimmer-progress">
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
      data-testid="ringtone-trimmer-error"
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

export function RingtoneTrimmerTool() {
  // format + preset length + fades, persisted in this browser
  // (sow-ringtone-trimmer-settings-v1) and restored on mount. The audio file
  // itself is never persisted.
  const [settings, set] = useToolSettings('ringtone-trimmer', DEFAULTS)
  const { format, presetLen, fadeIn, fadeInDur, fadeOut, fadeOutDur } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [region, setRegion] = useState<AudioRegion | null>(null)
  const [duration, setDuration] = useState(0)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // True once the user has dragged/adjusted the region themselves — the
  // deferred "default middle 30 s" placement must never overwrite it.
  const touchedRef = useRef(false)
  const decodeRunRef = useRef(0)

  const acceptFile = useCallback((next: File | null) => {
    touchedRef.current = false
    setFile(next)
    setRegion(null)
    setDuration(0)
    setResult(null)
    setError('')
    setNotice('')
    const run = ++decodeRunRef.current
    if (!next) return
    // AudioPreview owns the decode that draws the waveform; this second,
    // deferred decode only learns the duration so a default "middle 30 s"
    // region can be placed before the user ever drags. Discarded if the
    // file changed or the user touched the region first.
    window.setTimeout(() => {
      decodeAudio(next)
        .then((buf) => {
          if (decodeRunRef.current !== run || touchedRef.current) return
          setDuration(buf.duration)
          const len = Math.min(30, buf.duration)
          setRegion({
            start: Math.max(0, (buf.duration - len) / 2),
            end: Math.min(buf.duration, (buf.duration + len) / 2),
          })
        })
        .catch(() => {
          // AudioPreview renders the honest decode failure; nothing to add.
        })
    }, 0)
  }, [])

  const onRegionChange = useCallback((r: AudioRegion | null) => {
    touchedRef.current = true
    setRegion(r)
  }, [])

  const applyPreset = useCallback(
    (len: PresetLen) => {
      set({ presetLen: len })
      if (duration <= 0) return
      const l = Math.min(len, duration)
      const center = region && region.end > region.start ? (region.start + region.end) / 2 : duration / 2
      const start = Math.max(0, Math.min(center - l / 2, duration - l))
      touchedRef.current = true
      setRegion({ start, end: start + l })
    },
    [duration, region, set],
  )

  async function run() {
    if (!file || busy) return
    if (!region || region.end - region.start < 0.08) {
      setError('Drag a region on the waveform first; or tap a length preset to place one.')
      return
    }
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`That audio is ${formatBytes(file.size)}; ${MAX_INPUT_LINE}`)
      return
    }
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
      const input = inputName(file)
      const output = `output.${format}`
      const mime = format === 'mp3' ? 'audio/mpeg' : format === 'm4a' ? 'audio/mp4' : 'audio/wav'

      // -ss before -i seeks the input; timestamps restart at 0 after the seek,
      // so the fade-out start is measured from the cut's own beginning.
      const len = Math.max(0.08, region.end - region.start)
      const filters: string[] = []
      if (fadeIn) filters.push(`afade=t=in:st=0:d=${Math.min(fadeInDur, len).toFixed(3)}`)
      if (fadeOut) {
        const d = Math.min(fadeOutDur, len)
        filters.push(`afade=t=out:st=${Math.max(0, len - d).toFixed(3)}:d=${d.toFixed(3)}`)
      }
      const codec =
        format === 'mp3'
          ? ['-c:a', 'libmp3lame', '-b:a', '320k']
          : format === 'm4a'
            ? ['-c:a', 'aac', '-b:a', '256k']
            : ['-c:a', 'pcm_s16le']
      const args = ['-ss', region.start.toFixed(3), '-t', len.toFixed(3), '-i', input, '-vn']
      if (filters.length > 0) args.push('-af', filters.join(','))
      args.push(...codec, output)

      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime,
        onProgress: (p) => setProgress(p),
      })
      const fades = [fadeIn ? 'fade-in' : '', fadeOut ? 'fade-out' : '']
        .filter(Boolean)
        .join(' and ')
      setResult({
        blob: res.blob,
        filename: `${baseName(file)}-ringtone.${format}`,
        note: `${FORMAT_LABEL[format]}: ${formatDuration(region.start)} to ${formatDuration(region.start + len)} of the source${fades ? `, ${fades} applied` : ''}. Listen before you download.`,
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

  const sel = region && region.end > region.start ? region : null
  const selLen = sel ? sel.end - sel.start : 0
  const selStart = sel ? sel.start : 0
  const selEnd = sel ? sel.end : 0

  return (
    <div className="flex flex-col gap-4" data-testid="ringtone-trimmer-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleAudioButton onSample={(f) => acceptFile(f)} testId="ringtone-trimmer-sample" />
        <EngineLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept={ACCEPT}
          multiple={false}
          title="Drop an audio file to cut a ringtone from"
          hint="MP3, M4A, WAV, AAC, OGG, FLAC or WebM. The file stays on this device"
        />

        {/* The proof: the real decoded waveform with the exact export region */}
        <AudioPreview file={file} region={region} onRegion={onRegionChange} testId="ringtone-trimmer-preview" />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            {/* Pill groups have no single native control to htmlFor — the
                Label's id is wired to the group via aria-labelledby. */}
            <Label id="ringtone-trimmer-length-label">Length preset</Label>
            <PillGroup labelledby="ringtone-trimmer-length-label" label="Ringtone length preset">
              {PRESET_LENS.map((l) => (
                <ChoicePill
                  key={l}
                  active={presetLen === l}
                  onClick={() => applyPreset(l)}
                  testId={`ringtone-trimmer-len-${l}`}
                >
                  {l} s
                </ChoicePill>
              ))}
            </PillGroup>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {selLen > 0
                ? `Selection ${formatDuration(selStart)} → ${formatDuration(selEnd)} (${selLen.toFixed(1)} s). Presets re-center on it.`
                : 'Presets center on the middle of the file until you drag a region.'}
            </p>
          </div>

          <div>
            <Label id="ringtone-trimmer-fades-label">Edge fades</Label>
            {/* aria-pressed toggles are real buttons, so the label above stays
                a visible heading and each toggle is named by its own text. */}
            <div className="mt-2 flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant={fadeIn ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-[44px]"
                  aria-pressed={fadeIn}
                  onClick={() => set({ fadeIn: !fadeIn })}
                  data-testid="ringtone-trimmer-fade-in"
                >
                  <TrendingUp className="mr-1 h-4 w-4" aria-hidden="true" /> Fade in
                </Button>
                {fadeIn &&
                  FADE_DURS.map((d) => (
                    <ChoicePill
                      key={d}
                      active={fadeInDur === d}
                      onClick={() => set({ fadeInDur: d })}
                      testId={`ringtone-trimmer-fade-in-dur-${d}`}
                    >
                      {d} s
                    </ChoicePill>
                  ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant={fadeOut ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-[44px]"
                  aria-pressed={fadeOut}
                  onClick={() => set({ fadeOut: !fadeOut })}
                  data-testid="ringtone-trimmer-fade-out"
                >
                  <TrendingDown className="mr-1 h-4 w-4" aria-hidden="true" /> Fade out
                </Button>
                {fadeOut &&
                  FADE_DURS.map((d) => (
                    <ChoicePill
                      key={d}
                      active={fadeOutDur === d}
                      onClick={() => set({ fadeOutDur: d })}
                      testId={`ringtone-trimmer-fade-out-dur-${d}`}
                    >
                      {d} s
                    </ChoicePill>
                  ))}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Fades longer than the selection are trimmed to fit.
            </p>
          </div>

          <div>
            <Label id="ringtone-trimmer-format-label">Export format</Label>
            <PillGroup labelledby="ringtone-trimmer-format-label" label="Export format">
              {(['m4a', 'mp3', 'wav'] as RingtoneFormat[]).map((f) => (
                <ChoicePill
                  key={f}
                  active={format === f}
                  onClick={() => set({ format: f })}
                  testId={`ringtone-trimmer-format-${f}`}
                >
                  {FORMAT_LABEL[f]}
                </ChoicePill>
              ))}
            </PillGroup>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void run()}
            disabled={!file || busy}
            data-testid="ringtone-trimmer-run"
            className="min-h-[44px]"
          >
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Cutting…' : 'Cut ringtone'}
          </Button>
          {busy && (
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => cancelFfmpeg()}
              data-testid="ringtone-trimmer-cancel"
            >
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              {FORMAT_LABEL[format]}: the cut is exactly the highlighted region on the waveform above.
            </p>
          )}
        </div>
      </div>

      {busy && <ProgressLine progress={progress} label="Cutting the ringtone" />}
      {notice && (
        <p
          role="status"
          className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
          data-testid="ringtone-trimmer-notice"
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
          testId="ringtone-trimmer-result"
        />
      )}

      <PrivacyStrip detail="Cutting and encoding run on your CPU in this tab via ffmpeg.wasm; the audio never uploads. Only the format, length preset and fade choices are stored (sow-ringtone-trimmer-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default RingtoneTrimmerTool
