'use client'

// Spectrogram Viewer — a real spectrogram computed entirely in this tab.
//
// The file is decoded with the audio kit, then a hand-rolled radix-2
// Cooley–Tukey FFT (Hann window, 1024/2048/4096-point frames) turns the
// samples into magnitude columns that are painted onto a canvas: X is time,
// Y is frequency with 0 Hz at the bottom and the Nyquist limit at the top,
// and color maps −90 to −10 dB full scale (quieter than −90 dB paints as
// the floor — that floor is stated, not hidden). No library, no worker, no
// upload: the transform runs on this CPU while the page is open. Hovering
// the canvas reads back time, frequency and level from the exact column
// under the pointer; the <audio> element plays the real file and a playhead
// line tracks it via requestAnimationFrame while it plays; the PNG export
// is the canvas itself, pixel for pixel. The spectrogram IS the proof
// surface here — AudioWaveform is deliberately not used.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, ImageDown } from 'lucide-react'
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
  downloadBlob,
  formatBytes,
  PrivacyStrip,
  safeFilename,
} from '@/components/instant/instant-kit'
import { decodeAudio, formatDuration, SampleAudioButton } from '@/components/instant/audio-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

/* --------------------------------- settings -------------------------------- */

type FrameSize = 1024 | 2048 | 4096
type ColormapId = 'magma' | 'gray' | 'teal'

interface SpectrogramSettings {
  frameSize: FrameSize
  colormap: ColormapId
}

// Module-scope constant (useToolSettings doctrine): the hook merges stored
// settings over this object and its identity is part of the memo deps.
// Only the two control settings persist — never the audio file itself.
const DEFAULTS: SpectrogramSettings = { frameSize: 2048, colormap: 'magma' }

const FRAME_SIZES: FrameSize[] = [1024, 2048, 4096]

const COLORMAP_OPTIONS: Array<{ id: ColormapId; label: string }> = [
  { id: 'magma', label: 'Magma (perceptual)' },
  { id: 'gray', label: 'Grayscale' },
  { id: 'teal', label: 'Teal to amber' },
]

const AUDIO_ACCEPT = '.mp3,.m4a,.wav,.aac,.ogg,.flac,.webm,audio/*'

/* ----------------------------------- FFT ----------------------------------- */

/** In-place iterative radix-2 Cooley–Tukey FFT. `re` and `im` are equal-length
 *  power-of-two arrays; the transform overwrites them. The twiddle factor is
 *  stepped incrementally per stage, and the bit-reversal permutation runs
 *  first — the standard O(n log n) formulation, ~60 lines and nothing more. */
function fftInPlace(re: Float64Array, im: Float64Array): void {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      const tr = re[i]
      re[i] = re[j]
      re[j] = tr
      const ti = im[i]
      im[i] = im[j]
      im[j] = ti
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let start = 0; start < n; start += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < half; k++) {
        const a = start + k
        const b = a + half
        const vr = re[b] * cr - im[b] * ci
        const vi = re[b] * ci + im[b] * cr
        re[b] = re[a] - vr
        im[b] = im[a] - vi
        re[a] += vr
        im[a] += vi
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
}

/* -------------------------------- analysis --------------------------------- */

/** Analysis columns are decoupled from the display width: the transform runs
 *  1,024 columns and the canvas scales them, so the picture fills whatever
 *  width the layout gives it without recomputing on every resize. */
const ANALYSIS_COLUMNS = 1024
const DB_FLOOR = -90
const DB_CEIL = -10

interface SpectrogramData {
  columns: number
  bins: number
  /** dB full-scale per (column, bin); bin 0 is the lowest frequency. */
  db: Float32Array
  nyquist: number
  duration: number
  sampleRate: number
  frameSize: number
}

/** Frame the channel-0 samples with a Hann window, FFT each frame, and keep
 *  the single-sided magnitude spectrum in dB. Frames beyond the end of the
 *  clip are zero-padded, so short files still fill every column. */
function analyzeSpectrogram(buffer: AudioBuffer, frameSize: FrameSize): SpectrogramData {
  const samples = buffer.getChannelData(0)
  const n = frameSize
  const bins = n >> 1
  const columns = ANALYSIS_COLUMNS
  const span = Math.max(0, samples.length - n)
  const hop = Math.max(1, Math.floor(span / columns))
  const window = new Float64Array(n)
  for (let i = 0; i < n; i++) window[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / n))
  const re = new Float64Array(n)
  const im = new Float64Array(n)
  const db = new Float32Array(columns * bins)
  for (let col = 0; col < columns; col++) {
    const start = Math.min(col * hop, Math.max(0, samples.length - n))
    for (let i = 0; i < n; i++) {
      const s = start + i < samples.length ? samples[start + i] : 0
      re[i] = s * window[i]
      im[i] = 0
    }
    fftInPlace(re, im)
    const norm = 2 / n
    for (let b = 0; b < bins; b++) {
      const mag = Math.sqrt(re[b] * re[b] + im[b] * im[b]) * norm
      const level = 20 * Math.log10(mag + 1e-12)
      db[col * bins + b] = level
    }
  }
  return {
    columns,
    bins,
    db,
    nyquist: buffer.sampleRate / 2,
    duration: buffer.duration,
    sampleRate: buffer.sampleRate,
    frameSize: n,
  }
}

/* -------------------------------- colormaps -------------------------------- */

type Stop = [number, number, number]

// Magma approximated with five stops (the classic perceptual ramp); teal to
// amber is the house palette stretched across the same ramp shape.
const COLORMAP_STOPS: Record<ColormapId, Stop[]> = {
  magma: [
    [0, 2, 4],
    [81, 18, 124],
    [183, 55, 121],
    [252, 137, 97],
    [252, 253, 191],
  ],
  gray: [
    [12, 12, 14],
    [128, 128, 132],
    [250, 250, 250],
  ],
  teal: [
    [2, 12, 11],
    [15, 118, 110],
    [45, 212, 191],
    [251, 191, 36],
    [255, 251, 235],
  ],
}

function buildLut(stops: Stop[]): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 3)
  const segs = stops.length - 1
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * segs
    const s = Math.min(segs - 1, Math.floor(t))
    const f = t - s
    const a = stops[s]
    const b = stops[s + 1]
    lut[i * 3] = a[0] + (b[0] - a[0]) * f
    lut[i * 3 + 1] = a[1] + (b[1] - a[1]) * f
    lut[i * 3 + 2] = a[2] + (b[2] - a[2]) * f
  }
  return lut
}

const LUTS: Record<ColormapId, Uint8ClampedArray> = {
  magma: buildLut(COLORMAP_STOPS.magma),
  gray: buildLut(COLORMAP_STOPS.gray),
  teal: buildLut(COLORMAP_STOPS.teal),
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))

/** Paint the analysis into an offscreen canvas (row 0 = top = highest bin)
 *  and cache it per (data, colormap) — the per-frame playhead redraw is then
 *  one scaled drawImage plus a line, cheap enough for 60 fps. */
function paintOffscreen(data: SpectrogramData, colormap: ColormapId): HTMLCanvasElement | null {
  const off = document.createElement('canvas')
  off.width = data.columns
  off.height = data.bins
  const octx = off.getContext('2d')
  if (!octx) return null
  const img = octx.createImageData(data.columns, data.bins)
  const lut = LUTS[colormap]
  const px = img.data
  const scale = 255 / (DB_CEIL - DB_FLOOR)
  for (let row = 0; row < data.bins; row++) {
    const bin = data.bins - 1 - row
    const rowBase = row * data.columns * 4
    const binBase = bin
    for (let col = 0; col < data.columns; col++) {
      const level = data.db[col * data.bins + binBase]
      const idx = Math.max(0, Math.min(255, Math.round((level - DB_FLOOR) * scale))) * 3
      const o = rowBase + col * 4
      px[o] = lut[idx]
      px[o + 1] = lut[idx + 1]
      px[o + 2] = lut[idx + 2]
      px[o + 3] = 255
    }
  }
  octx.putImageData(img, 0, 0)
  return off
}

function readToken(el: Element, name: string, fallback: string): string {
  const v = getComputedStyle(el).getPropertyValue(name).trim()
  return v.length > 0 ? v : fallback
}

/* ---------------------------------- tool ----------------------------------- */

const CANVAS_HEIGHT = 256

interface HoverPoint {
  t: number
  hz: number
  db: number
}

export function SpectrogramTool() {
  const [settings, set] = useToolSettings<SpectrogramSettings>('spectrogram', DEFAULTS)
  // Stored settings are merged over DEFAULTS, but a stale or hand-edited
  // value must never reach the analyzer — validate against the real options.
  const frameSize: FrameSize = FRAME_SIZES.includes(settings.frameSize) ? settings.frameSize : 2048
  const colormap: ColormapId =
    settings.colormap === 'gray' || settings.colormap === 'teal' ? settings.colormap : 'magma'

  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null)
  const [data, setData] = useState<SpectrogramData | null>(null)
  const [decoding, setDecoding] = useState(false)
  const [error, setError] = useState('')
  const [playhead, setPlayhead] = useState<number | null>(null)
  const [hover, setHover] = useState<HoverPoint | null>(null)
  const [width, setWidth] = useState(0)

  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const urlRef = useRef('')
  const offRef = useRef<HTMLCanvasElement | null>(null)
  const offKeyRef = useRef('')
  const rafRef = useRef(0)
  const loadRunRef = useRef(0)
  const analyzeRunRef = useRef(0)

  const onFiles = useCallback((files: File[]) => {
    const picked = files[0]
    if (picked) setFile(picked)
  }, [])

  // Mint/revoke the object URL with the house deferred pattern; the decode
  // is guarded by a run id so a fast swap can never land a stale buffer.
  useEffect(() => {
    const run = ++loadRunRef.current
    const t = window.setTimeout(() => {
      const next = file ? URL.createObjectURL(file) : ''
      const old = urlRef.current
      urlRef.current = next
      setUrl(next)
      setBuffer(null)
      setData(null)
      setPlayhead(null)
      setError('')
      if (old) URL.revokeObjectURL(old)
      if (!file) return
      setDecoding(true)
      decodeAudio(file)
        .then((b) => {
          if (loadRunRef.current === run) {
            setBuffer(b)
            setDecoding(false)
          }
        })
        .catch(() => {
          if (loadRunRef.current === run) {
            setDecoding(false)
            setError('This browser could not decode this file — the format may be unsupported here.')
          }
        })
    }, 0)
    return () => {
      window.clearTimeout(t)
      cancelAnimationFrame(rafRef.current)
    }
  }, [file])

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  // Track the wrapper's width so the canvas and the analysis stay in sync.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const w = Math.floor(entries[0]?.contentRect.width ?? 0)
      setWidth((prev) => (prev === w ? prev : w))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // (Re)analyze when the buffer or the frame size changes — deferred a tick
  // so the state paint lands first, guarded by its own run id.
  useEffect(() => {
    if (!buffer) return
    const run = ++analyzeRunRef.current
    const t = window.setTimeout(() => {
      if (analyzeRunRef.current !== run) return
      setData(analyzeSpectrogram(buffer, frameSize))
    }, 0)
    return () => window.clearTimeout(t)
  }, [buffer, frameSize])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || width <= 0) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(CANVAS_HEIGHT * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (!data) {
      const muted = readToken(canvas, '--muted', '#f4f4f5')
      const fg = readToken(canvas, '--muted-foreground', '#71717a')
      ctx.fillStyle = muted
      ctx.fillRect(0, 0, width, CANVAS_HEIGHT)
      ctx.fillStyle = fg
      ctx.font = '13px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Load audio to see its spectrogram', width / 2, CANVAS_HEIGHT / 2)
      return
    }
    const key = `${data.columns}x${data.bins}:${colormap}:${data.frameSize}:${data.sampleRate}:${data.duration}`
    if (!offRef.current || offKeyRef.current !== key) {
      offRef.current = paintOffscreen(data, colormap)
      offKeyRef.current = key
    }
    const off = offRef.current
    if (off) {
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(off, 0, 0, width, CANVAS_HEIGHT)
    }
    if (playhead != null && data.duration > 0 && playhead >= 0 && playhead <= data.duration) {
      const fg = readToken(canvas, '--foreground', '#0f172a')
      const x = (playhead / data.duration) * width
      ctx.fillStyle = fg
      ctx.globalAlpha = 0.85
      ctx.fillRect(x - 0.5, 0, 1.5, CANVAS_HEIGHT)
      ctx.globalAlpha = 1
    }
  }, [data, colormap, width, playhead])

  useEffect(() => {
    draw()
  }, [draw])

  // Playhead follows playback via rAF while playing, then stops cleanly.
  const startTicker = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    const tick = () => {
      const a = audioRef.current
      if (!a || a.paused) return
      setPlayhead(a.currentTime)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const seek = useCallback((clientX: number) => {
    const canvas = canvasRef.current
    const a = audioRef.current
    if (!canvas || !a) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0) return
    const ratio = clamp01((clientX - rect.left) / rect.width)
    const t = ratio * a.duration
    a.currentTime = t
    setPlayhead(t)
  }, [])

  const hoverAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current
      if (!canvas || !data) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const fx = clamp01((clientX - rect.left) / rect.width)
      const fy = clamp01((clientY - rect.top) / rect.height)
      const col = Math.min(data.columns - 1, Math.floor(fx * data.columns))
      const row = Math.min(data.bins - 1, Math.floor(fy * data.bins))
      const bin = data.bins - 1 - row
      setHover({
        t: fx * data.duration,
        hz: ((bin + 0.5) / data.bins) * data.nyquist,
        db: data.db[col * data.bins + bin],
      })
    },
    [data],
  )

  const pngName = useMemo(() => {
    const base = file
      ? safeFilename(`${file.name.replace(/\.[^.]+$/, '')} spectrogram`, 'spectrogram')
      : 'spectrogram'
    return `${base}.png`
  }, [file])

  const exportPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !data) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, pngName)
    }, 'image/png')
  }, [data, pngName])

  const fmtHz = (hz: number): string =>
    hz >= 1000 ? `${(hz / 1000).toFixed(2)} kHz` : `${Math.round(hz)} Hz`

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="spectrogram-frame">Frame size</Label>
          <Select
            value={String(frameSize)}
            onValueChange={(v) => {
              const n = Number(v) as FrameSize
              if (FRAME_SIZES.includes(n)) set({ frameSize: n })
            }}
          >
            <SelectTrigger id="spectrogram-frame" className="w-44 min-h-[44px]" data-testid="spectrogram-frame">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FRAME_SIZES.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} points
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="spectrogram-colormap">Colormap</Label>
          <Select value={colormap} onValueChange={(v) => set({ colormap: v as ColormapId })}>
            <SelectTrigger id="spectrogram-colormap" className="w-52 min-h-[44px]" data-testid="spectrogram-colormap">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COLORMAP_OPTIONS.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="pb-2 text-xs text-muted-foreground">
          Bigger frames resolve frequencies finer and blur time; the choices are remembered in this
          browser.
        </p>
      </div>

      <div className="mt-4">
        <DropZone
          onFiles={onFiles}
          accept={AUDIO_ACCEPT}
          multiple={false}
          title="Drop an audio file"
          hint="MP3, WAV, M4A, OGG and friends — decoded in this tab"
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <SampleAudioButton testId="spectrogram-sample" onSample={setFile} />
        {file && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            disabled={!data}
            onClick={exportPng}
            data-testid="spectrogram-png"
          >
            <ImageDown className="mr-1 h-4 w-4" aria-hidden="true" /> Export PNG
          </Button>
        )}
      </div>

      {decoding && (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Decoding… <Loader2 className="inline h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        </p>
      )}
      {error && (
        <p
          role="alert"
          data-testid="spectrogram-error"
          className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {buffer && (
        <p role="status" data-testid="spectrogram-meta" className="mt-3 text-xs text-muted-foreground">
          {file?.name} — {formatBytes(file?.size ?? 0)} — {formatDuration(buffer.duration)} at{' '}
          {buffer.sampleRate.toLocaleString()} Hz — {data ? `${data.columns.toLocaleString()} FFT columns of ${data.frameSize} points, hop ${Math.max(1, Math.floor(Math.max(0, buffer.getChannelData(0).length - data.frameSize) / data.columns))} samples` : 'analyzing…'}
        </p>
      )}

      <div ref={wrapRef} className="mt-4">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={
            data
              ? `Spectrogram of ${file?.name ?? 'the loaded audio'} — time left to right, 0 Hz at the bottom, ${data.nyquist.toLocaleString()} Hz at the top, color mapped from −90 to −10 dB.`
              : 'Spectrogram canvas — waiting for audio'
          }
          className="block w-full cursor-crosshair rounded-lg border bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          style={{ height: CANVAS_HEIGHT }}
          data-testid="spectrogram-canvas"
          onPointerMove={(e) => hoverAt(e.clientX, e.clientY)}
          onPointerLeave={() => setHover(null)}
          onClick={(e) => seek(e.clientX)}
          onKeyDown={(e) => {
            const a = audioRef.current
            if (!a || !data) return
            if (e.key === 'ArrowLeft') {
              e.preventDefault()
              a.currentTime = Math.max(0, a.currentTime - 1)
              setPlayhead(a.currentTime)
            } else if (e.key === 'ArrowRight') {
              e.preventDefault()
              a.currentTime = Math.min(data.duration, a.currentTime + 1)
              setPlayhead(a.currentTime)
            }
          }}
        />
      </div>
      <p
        role="status"
        data-testid="spectrogram-readout"
        className="mt-2 font-mono text-xs text-muted-foreground"
      >
        {hover && data
          ? `t ${formatDuration(hover.t)} · ${fmtHz(hover.hz)} · ${hover.db.toFixed(1)} dB (full scale; below ${DB_FLOOR} dB is the floor)`
          : 'Hover the spectrogram to read time, frequency and level. Click to seek.'}
      </p>
      {data && (
        <p className="mt-1 text-xs text-muted-foreground">
          X: 0:00.0 to {formatDuration(data.duration)} · Y: 0 Hz (bottom) to{' '}
          {data.nyquist.toLocaleString()} Hz (Nyquist, top) · color maps {DB_FLOOR} to {DB_CEIL} dB
          full scale.
        </p>
      )}

      {url && (
        <audio
          ref={audioRef}
          src={url}
          controls
          className="mt-4 w-full"
          aria-label="Input audio player"
          data-testid="spectrogram-player"
          onPlay={startTicker}
          onPause={() => cancelAnimationFrame(rafRef.current)}
          onEnded={() => cancelAnimationFrame(rafRef.current)}
          onTimeUpdate={(e) => {
            if (e.currentTarget.paused) setPlayhead(e.currentTarget.currentTime)
          }}
        />
      )}

      <p className="mt-3 text-xs text-muted-foreground">
        The FFT, the colormaps and the PNG all happen in this tab from your file — nothing leaves
        the browser. Downloading the PNG writes the exact canvas you are looking at.
      </p>

      <PrivacyStrip detail="Everything is computed in this tab from your file — nothing leaves the browser. Your frame size and colormap stay in this browser (sow-spectrogram-settings-v1); the audio itself is never stored." />
    </div>
  )
}
