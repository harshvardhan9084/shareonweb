'use client'

// Audio Visualizer Export — record an animated video OF your audio, entirely
// in this tab. A live AnalyserNode drives the canvas (frequency bars, wave
// line, or a dual ripple) while canvas.captureStream(30) plus the audio
// track (MediaElementAudioSourceNode → MediaStreamAudioDestinationNode, also
// connected to ctx.destination so the operator hears it) feed a MediaRecorder
// in an honest fallback chain (vp8/opus preferred). The capture runs in REAL
// TIME — a three-minute track takes three minutes — and the page says so
// with a live elapsed/total line and a Stop button that finalizes early.
// Nothing auto-starts: the Generate button, clicked by a human, is what
// begins playback and capture. Re-runs tear the previous capture down via a
// run id; every track, node and object URL is released on swap or unmount.
// Nothing uploads, ever — the recording is written by this tab alone.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Play, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropZone,
  formatBytes,
  PrivacyStrip,
  safeFilename,
} from '@/components/instant/instant-kit'
import { decodeAudio, formatDuration, getAudioContext, SampleAudioButton } from '@/components/instant/audio-kit'
import { VideoResult } from '@/components/instant/video-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

/* --------------------------------- settings -------------------------------- */

type VizStyle = 'bars' | 'wave' | 'ripple'
type VizTheme = 'teal' | 'amber' | 'mono'
type VizResolution = '720' | '1080'

interface VisualizerSettings {
  style: VizStyle
  theme: VizTheme
  resolution: VizResolution
}

// Module-scope constant (useToolSettings doctrine). Only the three control
// settings persist — never the audio file.
const DEFAULTS: VisualizerSettings = { style: 'bars', theme: 'teal', resolution: '720' }

const STYLE_OPTIONS: Array<{ id: VizStyle; label: string }> = [
  { id: 'bars', label: 'Bars' },
  { id: 'wave', label: 'Wave line' },
  { id: 'ripple', label: 'Dual ripple' },
]

const THEME_OPTIONS: Array<{ id: VizTheme; label: string }> = [
  { id: 'teal', label: 'Teal' },
  { id: 'amber', label: 'Amber' },
  { id: 'mono', label: 'Monochrome' },
]

const RESOLUTIONS: Record<VizResolution, { w: number; h: number; label: string }> = {
  '720': { w: 1280, h: 720, label: '1280 × 720' },
  '1080': { w: 1920, h: 1080, label: '1920 × 1080' },
}

const AUDIO_ACCEPT = '.mp3,.m4a,.wav,.aac,.ogg,.flac,.webm,audio/*'

/** Honest codec fallback chain: vp8/opus first (universal + permissive),
 *  then vp9/opus, then bare WebM; empty means this browser has no recorder. */
function pickRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return ''
  const candidates = [
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9,opus',
    'video/webm',
  ]
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
}

/* --------------------------------- drawing --------------------------------- */

interface Palette {
  bg: string
  accent: string
  dim: string
}

const PALETTES: Record<VizTheme, Palette> = {
  teal: { bg: '#04110f', accent: '#2dd4bf', dim: 'rgba(45,212,191,0.35)' },
  amber: { bg: '#140b02', accent: '#f59e0b', dim: 'rgba(245,158,11,0.35)' },
  mono: { bg: '#0a0a0a', accent: '#fafafa', dim: 'rgba(250,250,250,0.32)' },
}

const BAR_COUNT = 96

interface FrameInput {
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  style: VizStyle
  palette: Palette
  /** FFT magnitudes 0..255, null for the synthetic still preview. */
  freq: Uint8Array | null
  /** Time-domain samples around 128, null for the synthetic still preview. */
  wave: Uint8Array | null
}

/** One video frame. Same function for the still preview and the recording,
 *  so what you see before Generate is exactly what gets recorded. */
function drawFrame(input: FrameInput): void {
  const { ctx, w, h, style, palette, freq, wave } = input
  ctx.fillStyle = palette.bg
  ctx.fillRect(0, 0, w, h)

  if (style === 'bars') {
    const usable = h * 0.78
    const base = h * 0.92
    const gap = Math.max(2, (w / BAR_COUNT) * 0.25)
    const barW = w / BAR_COUNT - gap
    for (let b = 0; b < BAR_COUNT; b++) {
      let level: number
      if (freq) {
        const from = Math.floor((b * freq.length) / BAR_COUNT)
        const to = Math.max(from + 1, Math.floor(((b + 1) * freq.length) / BAR_COUNT))
        let sum = 0
        for (let i = from; i < to; i++) sum += freq[i]
        level = sum / (to - from) / 255
      } else {
        // Synthetic still: a gentle decaying slope so the preview reads as a
        // shape, clearly labeled as such below the canvas.
        level = (Math.sin(b * 0.11 + 1.4) * 0.5 + 0.5) * Math.exp(-b / (BAR_COUNT * 0.55)) * 0.72
      }
      const barH = Math.max(2, Math.pow(level, 1.5) * usable)
      ctx.fillStyle = b % 2 === 0 ? palette.accent : palette.dim
      ctx.fillRect(b * (barW + gap), base - barH, barW, barH)
    }
    return
  }

  const mid = h / 2
  const amp = h * 0.34
  const drawWave = (data: Uint8Array | null, scale: number, phase: number, color: string, width: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    const points = 256
    for (let i = 0; i <= points; i++) {
      const x = (i / points) * w
      let y: number
      if (data) {
        const v = data[Math.floor((i / points) * (data.length - 1))] - 128
        y = mid + (v / 128) * amp * scale * (i % 2 === 0 ? 1 : 0.9) * Math.cos(phase + x * 0.002)
      } else {
        y =
          mid +
          Math.sin(i * 0.06 + phase) * amp * 0.6 * scale * Math.exp(-Math.abs(i - points / 2) / (points / 3))
      }
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  if (style === 'wave') {
    ctx.shadowColor = palette.dim
    ctx.shadowBlur = 14
    drawWave(wave, 1, 0, palette.accent, 3)
    ctx.shadowBlur = 0
    return
  }

  // Dual ripple: the same signal mirrored above and below the midline, the
  // lower copy dimmer, so the motion reads as two facing waves.
  ctx.shadowColor = palette.dim
  ctx.shadowBlur = 10
  drawWave(wave, 0.85, 0, palette.accent, 3)
  ctx.shadowBlur = 0
  ctx.save()
  ctx.translate(0, mid * 2)
  ctx.scale(1, -1)
  drawWave(wave, 0.55, 1.1, palette.dim, 2)
  ctx.restore()
}

/* ---------------------------------- tool ----------------------------------- */

type Phase = 'idle' | 'recording'

interface CaptureResult {
  blob: Blob
  mime: string
  width: number
  height: number
}

export function AudioVisualizerTool() {
  const [settings, set] = useToolSettings<VisualizerSettings>('audio-visualizer', DEFAULTS)
  const style: VizStyle =
    settings.style === 'bars' || settings.style === 'wave' || settings.style === 'ripple'
      ? settings.style
      : 'bars'
  const theme: VizTheme =
    settings.theme === 'teal' || settings.theme === 'amber' || settings.theme === 'mono'
      ? settings.theme
      : 'teal'
  const resolution: VizResolution =
    settings.resolution === '720' || settings.resolution === '1080' ? settings.resolution : '720'
  const dims = RESOLUTIONS[resolution]

  const [file, setFile] = useState<File | null>(null)
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null)
  const [error, setError] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<CaptureResult | null>(null)
  const [recSupported, setRecSupported] = useState(true)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const runRef = useRef(0)
  const rafRef = useRef(0)
  const tickerRef = useRef(0)
  const teardownRef = useRef<(() => void) | null>(null)
  // The user-facing Stop for the CURRENT capture — re-armed by every run.
  const finalizeRef = useRef<(() => void) | null>(null)

  const onFiles = useCallback((files: File[]) => {
    const picked = files[0]
    if (picked) setFile(picked)
  }, [])

  // Decode on load (deferred, run-guarded — the house pattern). A file swap
  // also tears down any capture that is still running.
  useEffect(() => {
    const run = ++runRef.current
    teardownRef.current?.()
    teardownRef.current = null
    const t = window.setTimeout(() => {
      setBuffer(null)
      setResult(null)
      setError('')
      setElapsed(0)
      if (!file) return
      decodeAudio(file)
        .then((b) => {
          if (runRef.current === run) setBuffer(b)
        })
        .catch(() => {
          if (runRef.current === run)
            setError('This browser could not decode this file — the format may be unsupported here.')
        })
    }, 0)
    return () => window.clearTimeout(t)
  }, [file])

  // Support probe after mount (SSR-safe deferred probe, like the other tools).
  useEffect(() => {
    const t = window.setTimeout(() => {
      setRecSupported(pickRecorderMime() !== '' && 'captureStream' in HTMLCanvasElement.prototype)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Still preview when idle: the chosen style and theme on the real canvas
  // resolution, drawn from synthetic data and honestly labeled as a still.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || phase !== 'idle') return
    canvas.width = dims.w
    canvas.height = dims.h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawFrame({ ctx, w: dims.w, h: dims.h, style, palette: PALETTES[theme], freq: null, wave: null })
  }, [phase, style, theme, dims])

  // Unmount: kill the run and tear everything down.
  useEffect(() => {
    return () => {
      runRef.current += 1
      teardownRef.current?.()
    }
  }, [])

  const start = useCallback(async () => {
    if (!file || !buffer || phase === 'recording') return
    const mime = pickRecorderMime()
    if (!mime) {
      setError('This browser has no MediaRecorder, so it cannot write a video — try Chrome, Edge or Firefox.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return

    // A re-run must tear the previous capture down cleanly first.
    runRef.current += 1
    const teardown = teardownRef.current
    teardown?.()
    const run = runRef.current

    setError('')
    setResult(null)
    setElapsed(0)

    const url = URL.createObjectURL(file)
    const audio = document.createElement('audio')
    audio.src = url
    audio.preload = 'auto'

    let rec: MediaRecorder | null = null
    let stream: MediaStream | null = null
    let source: MediaElementAudioSourceNode | null = null
    let analyser: AnalyserNode | null = null
    let dest: MediaStreamAudioDestinationNode | null = null

    const cleanup = () => {
      cancelAnimationFrame(rafRef.current)
      window.clearInterval(tickerRef.current)
      if (rec && rec.state !== 'inactive') {
        try {
          rec.stop()
        } catch {
          /* already stopped */
        }
      }
      try {
        audio.pause()
      } catch {
        /* not playing */
      }
      audio.removeAttribute('src')
      audio.load()
      source?.disconnect()
      analyser?.disconnect()
      dest?.disconnect()
      stream?.getTracks().forEach((tr) => tr.stop())
      URL.revokeObjectURL(url)
      setPhase('idle')
    }
    teardownRef.current = cleanup

    try {
      const ctx = getAudioContext()
      try {
        await ctx.resume()
      } catch {
        /* a suspended context fails the run below with an honest error */
      }
      if (ctx.state !== 'running') throw new Error('suspended')

      source = ctx.createMediaElementSource(audio)
      analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.8
      dest = ctx.createMediaStreamDestination()
      source.connect(analyser)
      // Both branches matter: dest feeds the recording, destination feeds the
      // operator's speakers — the capture must not mute the room.
      analyser.connect(dest)
      analyser.connect(ctx.destination)

      canvas.width = dims.w
      canvas.height = dims.h

      stream = canvas.captureStream(30)
      const audioTrack = dest.stream.getAudioTracks()[0]
      if (audioTrack) stream.addTrack(audioTrack)

      const chunks: Blob[] = []
      const recorder = new MediaRecorder(stream, { mimeType: mime })
      rec = recorder
      // finalizing is set ONLY by the user's Stop or the track's natural end;
      // a teardown (file swap, unmount, recorder error) leaves it false, so a
      // discarded run can never hand back a half-written file as a result.
      let finalizing = false
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      recorder.onstop = () => {
        if (finalizing && runRef.current === run) {
          const blob = new Blob(chunks, { type: 'video/webm' })
          if (blob.size > 0) setResult({ blob, mime, width: dims.w, height: dims.h })
        }
        cleanup()
      }
      recorder.onerror = () => {
        if (runRef.current !== run) return
        setError('The recorder failed mid-capture — the partial file was discarded. Try again.')
        cleanup()
      }
      const finalize = () => {
        if (runRef.current !== run) return
        finalizing = true
        try {
          audio.pause()
        } catch {
          /* not playing */
        }
        if (rec && rec.state !== 'inactive') {
          try {
            rec.stop() // the final chunk lands, onstop assembles, cleanup runs
          } catch {
            cleanup()
          }
        } else {
          cleanup()
        }
      }
      finalizeRef.current = finalize
      audio.onended = () => {
        if (runRef.current !== run) return
        finalize()
      }

      const freq = new Uint8Array(analyser.frequencyBinCount)
      const wave = new Uint8Array(analyser.fftSize)
      const loop = () => {
        if (runRef.current !== run || !analyser) return
        analyser.getByteFrequencyData(freq)
        analyser.getByteTimeDomainData(wave)
        const c2d = canvas.getContext('2d')
        if (c2d) {
          drawFrame({ ctx: c2d, w: dims.w, h: dims.h, style, palette: PALETTES[theme], freq, wave })
        }
        rafRef.current = requestAnimationFrame(loop)
      }

      // Wait for the recorder's real start event — the onerror property above
      // stays wired for mid-capture failures, so this promise only resolves
      // on start or after an honest 5s give-up.
      const started = new Promise<boolean>((resolve) => {
        recorder.addEventListener('start', () => resolve(true), { once: true })
        window.setTimeout(() => resolve(false), 5000)
      })
      recorder.start(250)
      const confirmed = await started
      if (runRef.current !== run) return
      if (!confirmed) throw new Error('recstart')

      await audio.play()
      setPhase('recording')
      rafRef.current = requestAnimationFrame(loop)
      tickerRef.current = window.setInterval(() => {
        if (runRef.current !== run) return
        setElapsed(audio.currentTime)
      }, 250)
    } catch (err) {
      if (runRef.current !== run) return
      const why =
        err instanceof Error && err.message === 'recstart'
          ? 'The recorder never confirmed it started — the capture was abandoned with nothing half-written.'
          : err instanceof Error && err.message === 'suspended'
            ? 'The browser would not start its audio engine — press play once anywhere, then try again.'
            : 'The capture could not start in this browser — the combination of canvas, audio and recorder it needs is unavailable here.'
      setError(why)
      runRef.current += 1
      teardownRef.current?.()
      teardownRef.current = null
    }
  }, [file, buffer, phase, style, theme, dims])

  const baseName = file ? safeFilename(file.name.replace(/\.[^.]+$/, ''), 'audio') : 'audio'

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="audio-visualizer-style">Style</Label>
          <Select value={style} onValueChange={(v) => set({ style: v as VizStyle })}>
            <SelectTrigger id="audio-visualizer-style" className="w-40 min-h-[44px]" data-testid="audio-visualizer-style">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STYLE_OPTIONS.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="audio-visualizer-theme">Color theme</Label>
          <Select value={theme} onValueChange={(v) => set({ theme: v as VizTheme })}>
            <SelectTrigger id="audio-visualizer-theme" className="w-40 min-h-[44px]" data-testid="audio-visualizer-theme">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {THEME_OPTIONS.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="audio-visualizer-resolution">Resolution</Label>
          <Select value={resolution} onValueChange={(v) => set({ resolution: v as VizResolution })}>
            <SelectTrigger id="audio-visualizer-resolution" className="w-44 min-h-[44px]" data-testid="audio-visualizer-resolution">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(RESOLUTIONS) as VizResolution[]).map((r) => (
                <SelectItem key={r} value={r}>
                  {RESOLUTIONS[r].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="pb-2 text-xs text-muted-foreground">
          Style, theme and resolution are remembered in this browser.
        </p>
      </div>

      <div className="mt-4">
        <DropZone
          onFiles={onFiles}
          accept={AUDIO_ACCEPT}
          multiple={false}
          title="Drop an audio file"
          hint="MP3, WAV, M4A, OGG and friends — analyzed in this tab"
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <SampleAudioButton testId="audio-visualizer-sample" onSample={setFile} />
        {file && (
          <Button
            type="button"
            size="sm"
            className="min-h-[44px]"
            disabled={phase === 'recording' || !buffer || !recSupported}
            onClick={() => void start()}
            data-testid="audio-visualizer-run"
          >
            {phase === 'recording' ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="mr-1 h-4 w-4" aria-hidden="true" />
            )}
            Generate video
          </Button>
        )}
        {phase === 'recording' && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            onClick={() => finalizeRef.current?.()}
            data-testid="audio-visualizer-stop"
          >
            <Square className="mr-1 h-4 w-4" aria-hidden="true" /> Stop and finalize
          </Button>
        )}
      </div>

      {!recSupported && (
        <p
          role="alert"
          data-testid="audio-visualizer-unsupported"
          className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          This browser has no MediaRecorder (or no canvas capture), so it cannot write a video
          file. Chrome, Edge and Firefox can; the page will not pretend otherwise.
        </p>
      )}
      {error && (
        <p
          role="alert"
          data-testid="audio-visualizer-error"
          className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {buffer && (
        <p role="status" data-testid="audio-visualizer-meta" className="mt-3 text-xs text-muted-foreground">
          {file?.name} — {formatBytes(file?.size ?? 0)} — {formatDuration(buffer.duration)} at{' '}
          {buffer.sampleRate.toLocaleString()} Hz
        </p>
      )}

      <div className="mt-4 overflow-hidden rounded-lg border">
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ aspectRatio: '16 / 9' }}
          aria-label="Visualizer canvas — a still preview of the chosen style before recording, then the live capture"
          data-testid="audio-visualizer-canvas"
        />
      </div>
      {phase === 'recording' ? (
        <p role="status" data-testid="audio-visualizer-elapsed" className="mt-2 text-xs text-muted-foreground">
          Captured {formatDuration(elapsed)} of {formatDuration(buffer?.duration ?? 0)} — the capture
          runs in real time, a {formatDuration(buffer?.duration ?? 0)} track takes{' '}
          {formatDuration(buffer?.duration ?? 0)}. Stop early any time; the recording finalizes
          automatically when the track ends.
        </p>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          Still preview of the chosen style and theme at {dims.w}×{dims.h} — Generate records the
          real animation with your audio playing.
        </p>
      )}

      {result && (
        <div className="mt-4">
          <VideoResult
            blob={result.blob}
            filename={`${baseName}-visualizer.webm`}
            media="video"
            note={`${result.width}×${result.height}, ${result.mime} — drawn and recorded in this tab in real time; nothing uploaded.`}
            testId="audio-visualizer-result"
          />
        </div>
      )}

      <PrivacyStrip detail="Your audio is analyzed and drawn in this tab; the recording is written by this tab, nothing is uploaded. Style, theme and resolution stay in this browser (sow-audio-visualizer-settings-v1); the audio file itself is never stored." />
    </div>
  )
}
