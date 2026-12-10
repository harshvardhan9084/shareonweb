'use client'

// audio-kit — the shared proof surface for the audio tool family (Q5).
//
// The audio family's rule (vision pillar 2, applied to sound): every tool
// shows the real waveform of the exact input BEFORE any encode runs — the
// region you selected is highlighted on the waveform, scrubbing moves the
// playhead through the real audio, and the result panel plays the exact
// export blob before download. Sample audio is synthesized in this tab
// (OfflineAudioContext), never fetched, so a visitor can feel any tool
// before offering it a file. The WAV encoder here is also the assembler
// the gateway TTS export tool uses to stitch its chunks into one file.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Loader2, Music, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { toast } from 'sonner'

/* ------------------------------- primitives ------------------------------- */

export interface AudioRegion {
  start: number
  end: number
}

let sharedCtx: AudioContext | null = null

/** One AudioContext for the whole family — browsers cap live contexts and
 *  every decode in this kit can share the device's clock safely. */
export function getAudioContext(): AudioContext {
  if (!sharedCtx) {
    const Ctor: typeof AudioContext =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) throw new Error('Web Audio is not available in this browser')
    sharedCtx = new Ctor()
  }
  if (sharedCtx.state === 'suspended') void sharedCtx.resume()
  return sharedCtx
}

/** Decode a file (or fresh bytes) to an AudioBuffer. decodeAudioData detaches
 *  the buffer it is given, so File sources are always read into a fresh copy. */
export async function decodeAudio(source: File | ArrayBuffer): Promise<AudioBuffer> {
  const bytes = source instanceof File ? await source.arrayBuffer() : source.slice(0)
  return await getAudioContext().decodeAudioData(bytes)
}

/** m:ss.d — the audio family's one duration format. */
export function formatDuration(t: number): string {
  const m = Math.floor(t / 60)
  const s = t - m * 60
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`
}

/** Encode an AudioBuffer as a 16-bit PCM WAV Blob — the honest, universal
 *  assembler for tool output (ringtone, TTS chunks, white noise, anything
 *  that exists in this tab as an AudioBuffer). */
export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numCh = Math.min(buffer.numberOfChannels, 2)
  const len = buffer.length
  const sampleRate = buffer.sampleRate
  const bytesPerSample = 2
  const blockAlign = numCh * bytesPerSample
  const dataSize = len * blockAlign
  const out = new ArrayBuffer(44 + dataSize)
  const view = new DataView(out)
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i))
  }
  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, numCh, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataSize, true)
  const chans: Float32Array[] = []
  for (let c = 0; c < numCh; c++) chans.push(buffer.getChannelData(c))
  let off = 44
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      const v = Math.max(-1, Math.min(1, chans[c][i]))
      view.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7fff, true)
      off += 2
    }
  }
  return new Blob([out], { type: 'audio/wav' })
}

/* ------------------------------ sample audio ------------------------------ */

/** Synthesize a short pleasant clip entirely in this tab — a pentatonic
 *  pluck melody over a soft pad, ~6 seconds of WAV. Never fetched. */
export async function buildSampleAudio(): Promise<File> {
  const sr = 48000
  const dur = 6
  const OfflineCtor: typeof OfflineAudioContext =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext })
      .webkitOfflineAudioContext
  if (!OfflineCtor) throw new Error('Web Audio is not available in this browser')
  const ctx = new OfflineCtor(1, sr * dur, sr)
  const freqs = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]
  for (let i = 0; i < 14; i++) {
    const t = 0.15 + i * 0.38
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freqs[i % freqs.length]
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.6)
  }
  // A soft pad underneath so the waveform has body, not just spikes.
  const pad = ctx.createOscillator()
  const padGain = ctx.createGain()
  pad.type = 'triangle'
  pad.frequency.value = 130.81
  padGain.gain.setValueAtTime(0.0001, 0)
  padGain.gain.linearRampToValueAtTime(0.12, 0.6)
  padGain.gain.setValueAtTime(0.12, dur - 0.8)
  padGain.gain.linearRampToValueAtTime(0.0001, dur - 0.05)
  pad.connect(padGain).connect(ctx.destination)
  pad.start(0)
  pad.stop(dur)
  const rendered = await ctx.startRendering()
  const blob = audioBufferToWav(rendered)
  return new File([blob], 'sample-audio.wav', { type: 'audio/wav' })
}

/** Shared "try a sample audio" button — synthesizes in-tab, honest on failure. */
export function SampleAudioButton({ onSample, testId }: { onSample: (f: File) => void; testId?: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <Button
      variant="outline"
      size="sm"
      className="min-h-[44px] border-border"
      disabled={busy}
      data-testid={testId ?? 'audio-sample'}
      onClick={() => {
        setBusy(true)
        void buildSampleAudio()
          .then(onSample)
          .catch(() => {
            toast.error('This browser cannot synthesize audio — drop a sound file instead.')
          })
          .finally(() => setBusy(false))
      }}
    >
      {busy ? (
        <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Sparkles className="mr-1 h-4 w-4" aria-hidden="true" />
      )}
      Try a sample audio
    </Button>
  )
}

/* -------------------------------- waveform -------------------------------- */

interface Peaks {
  min: Float32Array
  max: Float32Array
  peak: number
}

/** Min/max peaks per pixel bucket, channel 0, cached per (buffer, width). */
function computePeaks(buffer: AudioBuffer, width: number): Peaks {
  const ch = buffer.getChannelData(0)
  const min = new Float32Array(width)
  const max = new Float32Array(width)
  const per = Math.max(1, Math.floor(ch.length / width))
  let peak = 0
  for (let x = 0; x < width; x++) {
    const from = x * per
    const to = Math.min(ch.length, from + per)
    let lo = 0
    let hi = 0
    for (let i = from; i < to; i++) {
      const v = ch[i]
      if (v < lo) lo = v
      if (v > hi) hi = v
    }
    min[x] = lo
    max[x] = hi
    if (-lo > peak) peak = -lo
    if (hi > peak) peak = hi
  }
  return { min, max, peak: peak || 1 }
}

function readToken(el: Element, name: string, fallback: string): string {
  const v = getComputedStyle(el).getPropertyValue(name).trim()
  return v.length > 0 ? v : fallback
}

/** AudioWaveform — the family's proof canvas: the real min/max waveform of
 *  the decoded input, an optional highlighted region (drag on the canvas to
 *  select; grab an edge to adjust), an optional playhead, and an optional
 *  overlay hook for tool-specific curves (the fade envelope, for one).
 *  Keyboard: the focused canvas moves the region end with Left/Right and
 *  the region start with Up/Down (Shift for 1 s) — every tool also renders
 *  precise sliders, so keyboard users always have an exact alternative. */
export function AudioWaveform({
  buffer,
  region,
  onRegion,
  playhead,
  overlay,
  height = 128,
  ariaLabel = 'Waveform of the loaded audio',
  onScrub,
  testId = 'audio-waveform',
}: {
  buffer: AudioBuffer
  region: AudioRegion | null
  onRegion?: (r: AudioRegion | null) => void
  playhead?: number | null
  overlay?: (ctx: CanvasRenderingContext2D, w: number, h: number, dur: number) => void
  height?: number
  ariaLabel?: string
  onScrub?: (t: number) => void
  testId?: string
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  const dur = buffer.duration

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

  const peaks = useMemo(() => (width > 0 ? computePeaks(buffer, width) : null), [buffer, width])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap || width <= 0 || !peaks) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    const fg = readToken(canvas, '--foreground', '#0f172a')
    const primary = readToken(canvas, '--primary', '#0f766e')
    const mid = height / 2
    const scale = (height / 2) * 0.92 / peaks.peak
    // The waveform body.
    ctx.strokeStyle = fg
    ctx.globalAlpha = 0.55
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 0; x < width; x++) {
      const yMin = mid - peaks.max[x] * scale
      const yMax = mid - peaks.min[x] * scale
      ctx.moveTo(x + 0.5, yMin)
      ctx.lineTo(x + 0.5, yMax)
    }
    ctx.stroke()
    ctx.globalAlpha = 1
    // Region highlight: dim outside, tint inside, hard edges with handles.
    if (region && region.end > region.start) {
      const x0 = (region.start / dur) * width
      const x1 = (region.end / dur) * width
      ctx.fillStyle = fg
      ctx.globalAlpha = 0.08
      ctx.fillRect(0, 0, x0, height)
      ctx.fillRect(x1, 0, width - x1, height)
      ctx.globalAlpha = 1
      ctx.fillStyle = primary
      ctx.globalAlpha = 0.16
      ctx.fillRect(x0, 0, x1 - x0, height)
      ctx.globalAlpha = 1
      ctx.fillStyle = primary
      ctx.fillRect(x0 - 1, 0, 2.5, height)
      ctx.fillRect(x1 - 1.5, 0, 2.5, height)
    }
    // Playhead line.
    if (playhead != null && playhead >= 0 && playhead <= dur) {
      const x = (playhead / dur) * width
      ctx.fillStyle = primary
      ctx.fillRect(x - 0.5, 0, 1.5, height)
    }
    overlay?.(ctx, width, height, dur)
    // `buffer` is deliberately not a dependency: `peaks` is derived from it
    // (buffer, width) and is the only thing the drawing reads.
  }, [width, height, peaks, region, playhead, overlay, dur])

  useEffect(() => {
    draw()
  }, [draw])

  // Pointer selection: drag selects a region (>= 0.08 s), grabbing near a
  // region edge adjusts that edge, and a plain click scrubs.
  const dragRef = useRef<{ anchor: number; mode: 'start' | 'end' | 'new' } | null>(null)
  const timeAt = (clientX: number): number => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return 0
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    return ratio * dur
  }

  return (
    <div ref={wrapRef} className="relative w-full select-none" data-testid={testId}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label={
          region && region.end > region.start
            ? `${ariaLabel}. Selected ${formatDuration(region.start)} to ${formatDuration(region.end)} of ${formatDuration(dur)}.`
            : `${ariaLabel}. ${formatDuration(dur)} total. Drag to select a region.`
        }
        className="block h-full w-full cursor-crosshair rounded-lg border bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        style={{ height }}
        onPointerDown={(e) => {
          const t = timeAt(e.clientX)
          const near = (edge: number) => Math.abs((edge / dur) * width - (e.clientX - (canvasRef.current?.getBoundingClientRect().left ?? 0))) < 7
          if (region && region.end > region.start && near(region.start)) {
            dragRef.current = { anchor: region.end, mode: 'start' }
          } else if (region && region.end > region.start && near(region.end)) {
            dragRef.current = { anchor: region.start, mode: 'end' }
          } else {
            dragRef.current = { anchor: t, mode: 'new' }
          }
          ;(e.target as Element).setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const drag = dragRef.current
          if (!drag) return
          const t = timeAt(e.clientX)
          if (drag.mode === 'new') {
            onRegion?.({ start: Math.min(drag.anchor, t), end: Math.max(drag.anchor, t) })
          } else if (drag.mode === 'start') {
            onRegion?.({ start: Math.min(drag.anchor, t), end: drag.anchor })
          } else {
            onRegion?.({ start: drag.anchor, end: Math.max(drag.anchor, t) })
          }
        }}
        onPointerUp={(e) => {
          const drag = dragRef.current
          dragRef.current = null
          ;(e.target as Element).releasePointerCapture(e.pointerId)
          if (!drag) return
          const t = timeAt(e.clientX)
          if (drag.mode === 'new') {
            const start = Math.min(drag.anchor, t)
            const end = Math.max(drag.anchor, t)
            if (end - start < 0.08) {
              onRegion?.(null)
              onScrub?.(t)
            }
          }
        }}
        onKeyDown={(e) => {
          const cur = region && region.end > region.start ? region : { start: 0, end: dur }
          const step = e.shiftKey ? 1 : 0.1
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            onRegion?.({ ...cur, end: Math.max(cur.start + 0.05, cur.end - step) })
          } else if (e.key === 'ArrowRight') {
            e.preventDefault()
            onRegion?.({ ...cur, end: Math.min(dur, cur.end + step) })
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            onRegion?.({ ...cur, start: Math.max(0, cur.start - step) })
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            onRegion?.({ ...cur, start: Math.min(cur.end - 0.05, cur.start + step) })
          }
        }}
      />
    </div>
  )
}

/* -------------------------------- preview --------------------------------- */

/** AudioPreview — the input's live proof: the decoded waveform, the real
 *  file playing in this tab, the playhead synced while it plays, and an
 *  honest decode status. A scrub on the waveform seeks the audio. */
export function AudioPreview({
  file,
  region,
  onRegion,
  overlay,
  height,
  testId = 'audio-preview',
}: {
  file: File | null
  region?: AudioRegion | null
  onRegion?: (r: AudioRegion | null) => void
  overlay?: (ctx: CanvasRenderingContext2D, w: number, h: number, dur: number) => void
  height?: number
  testId?: string
}) {
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [playhead, setPlayhead] = useState<number | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const urlRef = useRef('')
  const rafRef = useRef(0)
  const runRef = useRef(0)

  useEffect(() => {
    const run = ++runRef.current
    const t = window.setTimeout(() => {
      const next = file ? URL.createObjectURL(file) : ''
      const old = urlRef.current
      urlRef.current = next
      setUrl(next)
      setBuffer(null)
      setPlayhead(null)
      setError('')
      if (old) URL.revokeObjectURL(old)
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

  if (!file || (!url && !error)) return null

  return (
    <div className="flex flex-col gap-2">
      {buffer && (
        <AudioWaveform
          buffer={buffer}
          region={region ?? null}
          onRegion={onRegion}
          playhead={playhead}
          overlay={overlay}
          height={height}
          testId={`${testId}-waveform`}
          onScrub={(t) => {
            if (audioRef.current) audioRef.current.currentTime = t
            setPlayhead(t)
          }}
        />
      )}
      {url && (
        <audio
          ref={audioRef}
          src={url}
          controls
          className="w-full"
          aria-label="Input audio preview"
          data-testid={`${testId}-player`}
          onPlay={startTicker}
          onPause={() => cancelAnimationFrame(rafRef.current)}
          onEnded={() => cancelAnimationFrame(rafRef.current)}
          onTimeUpdate={(e) => {
            if (e.currentTarget.paused) setPlayhead(e.currentTarget.currentTime)
          }}
        />
      )}
      {buffer ? (
        <p role="status" className="text-xs text-muted-foreground" data-testid={`${testId}-meta`}>
          {file.name} — {formatBytes(file.size)} — {formatDuration(buffer.duration)} at {buffer.sampleRate.toLocaleString()} Hz
        </p>
      ) : error ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid={`${testId}-error`}>
          {error}
        </p>
      ) : (
        <p role="status" className="text-xs text-muted-foreground">
          Decoding… <Loader2 className="inline h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        </p>
      )}
    </div>
  )
}

/* ------------------------------ result panel ------------------------------ */

/** AudioResult — plays the exact export blob before download (the family's
 *  proof rule), with honest size math against the source and one download. */
export function AudioResult({
  blob,
  filename,
  sourceBytes,
  note,
  testId = 'audio-result',
}: {
  blob: Blob
  filename: string
  sourceBytes?: number
  note?: string
  testId?: string
}) {
  const [url, setUrl] = useState('')
  const urlRef = useRef('')

  const swap = useCallback((next: string) => {
    const old = urlRef.current
    urlRef.current = next
    setUrl(next)
    if (old) URL.revokeObjectURL(old)
  }, [])

  useEffect(() => {
    const t = window.setTimeout(() => swap(URL.createObjectURL(blob)), 0)
    return () => window.clearTimeout(t)
  }, [blob, swap])

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  const delta =
    sourceBytes != null && sourceBytes > 0
      ? ` (from ${formatBytes(sourceBytes)}, ${blob.size < sourceBytes ? '−' : '+'}${Math.abs(Math.round(((blob.size - sourceBytes) / sourceBytes) * 100))}%)`
      : ''

  return (
    <div role="status" className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm" data-testid={testId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium" data-testid={`${testId}-meta`}>
          <Music className="h-4 w-4" aria-hidden="true" />
          Result ready — {formatBytes(blob.size)}
          {delta}
        </span>
        <Button size="sm" className="min-h-[44px]" onClick={() => downloadBlob(blob, filename)} data-testid={`${testId}-download`}>
          <Download className="mr-1 h-4 w-4" aria-hidden="true" /> Download
        </Button>
      </div>
      {url && <audio src={url} controls className="w-full" aria-label="Processed audio result" />}
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  )
}
