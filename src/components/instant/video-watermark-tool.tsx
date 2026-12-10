'use client'

// Video Watermark — stamp text or a logo onto a video, entirely on this
// device via ffmpeg.wasm. The stamp is rendered client-side on a transparent
// canvas sized to the probe's reported video dimensions (text in Hanken
// Grotesk, or the logo image with its aspect kept), exported as a PNG with
// alpha preserved, and overlaid with ffmpeg's overlay filter — one honest
// re-encode. The proof frame composites the stamp onto a real frame grabbed
// from your file BEFORE the encode, so what you see is what gets baked in.
// Settings persist text/size/opacity/position/margin; the logo file never
// persists. The engine (~32 MB) self-hosts from /ffmpeg. Files never leave
// the tab.

import { useEffect, useRef, useState } from 'react'
import { Stamp, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'
import { useToolSettings } from '@/hooks/use-tool-settings'
import {
  EngineStatusLine,
  FfmpegAlert,
  FfmpegProgress,
  SampleClipButton,
  VideoProbe,
  VideoResult,
  grabFrame,
} from '@/components/instant/video-kit'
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

type WatermarkMode = 'text' | 'logo'
type NinePos = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br'

interface WatermarkSettings {
  mode: WatermarkMode
  /** The stamp text (text mode). */
  text: string
  /** Text height as % of video height, 3–20. */
  sizePct: number
  color: 'white' | 'black'
  /** 20–100. */
  opacity: number
  position: NinePos
  /** Distance from the edges as % of the shorter side, 2–15. */
  marginPct: number
  /** Logo width as % of video width, 5–40. */
  logoWidthPct: number
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
// The logo file is deliberately absent — files never persist.
const DEFAULTS: WatermarkSettings = {
  mode: 'text',
  text: 'ShareOnWeb',
  sizePct: 8,
  color: 'white',
  opacity: 85,
  position: 'br',
  marginPct: 5,
  logoWidthPct: 20,
}

const POSITIONS: ReadonlyArray<{ id: NinePos; label: string }> = [
  { id: 'tl', label: 'Top left' },
  { id: 'tc', label: 'Top center' },
  { id: 'tr', label: 'Top right' },
  { id: 'ml', label: 'Middle left' },
  { id: 'mc', label: 'Middle center' },
  { id: 'mr', label: 'Middle right' },
  { id: 'bl', label: 'Bottom left' },
  { id: 'bc', label: 'Bottom center' },
  { id: 'br', label: 'Bottom right' },
]

/** Top-left point for a w×h stamp placed at `pos` with `margin` inset. */
function stampPoint(pos: NinePos, W: number, H: number, w: number, h: number, margin: number): { x: number; y: number } {
  const x = pos.endsWith('l') ? margin : pos.endsWith('r') ? W - w - margin : (W - w) / 2
  const y = pos.startsWith('t') ? margin : pos.startsWith('b') ? H - h - margin : (H - h) / 2
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) }
}

interface StampOptions {
  mode: WatermarkMode
  text: string
  sizePct: number
  color: 'white' | 'black'
  opacity: number
  position: NinePos
  marginPct: number
  logoWidthPct: number
  logo: HTMLImageElement | null
}

/** Draw the stamp onto a ctx sized W×H. Text centers on its box; the logo
 *  keeps its aspect ratio and scales to the width percentage. */
function drawStamp(ctx: CanvasRenderingContext2D, W: number, H: number, o: StampOptions): void {
  ctx.save()
  ctx.globalAlpha = Math.min(1, Math.max(0.05, o.opacity / 100))
  const margin = Math.round((o.marginPct / 100) * Math.min(W, H))
  if (o.mode === 'text' && o.text.trim()) {
    const fontSize = Math.max(8, Math.round((o.sizePct / 100) * H))
    ctx.font = `600 ${fontSize}px "Hanken Grotesk", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = o.color === 'white' ? '#ffffff' : '#000000'
    const w = ctx.measureText(o.text).width
    const { x, y } = stampPoint(o.position, W, H, w, fontSize, margin)
    ctx.fillText(o.text, x + w / 2, y + fontSize / 2)
  } else if (o.mode === 'logo' && o.logo && o.logo.naturalWidth > 0) {
    const lw = Math.max(8, Math.round((o.logoWidthPct / 100) * W))
    const lh = Math.max(1, Math.round((lw * o.logo.naturalHeight) / o.logo.naturalWidth))
    const { x, y } = stampPoint(o.position, W, H, lw, lh, margin)
    ctx.drawImage(o.logo, x, y, lw, lh)
  }
  ctx.restore()
}

/** A transparent canvas carrying only the stamp — exported as wm.png. */
function buildStampCanvas(W: number, H: number, o: StampOptions): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  drawStamp(ctx, W, H, o)
  return canvas
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('load failed'))
    img.src = src
  })
}

function canvasToBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        reject(new Error('PNG export failed'))
        return
      }
      b.arrayBuffer()
        .then((ab) => resolve(new Uint8Array(ab)))
        .catch(reject)
    }, 'image/png')
  })
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoWatermarkTool() {
  // Stamp settings persist (sow-videowatermark-settings-v1); the logo file
  // itself is never persisted.
  const [settings, set] = useToolSettings('videowatermark', DEFAULTS)
  const { mode, text, sizePct, color, opacity, position, marginPct, logoWidthPct } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [probeDims, setProbeDims] = useState<{ width: number; height: number } | null>(null)
  const [duration, setDuration] = useState(0)
  const [scrubTime, setScrubTime] = useState<number | null>(null)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoReady, setLogoReady] = useState(false)
  const [logoVersion, setLogoVersion] = useState(0)
  const [proof, setProof] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')

  const logoRef = useRef<HTMLImageElement | null>(null)
  const logoUrlRef = useRef('')

  function acceptFile(next: File | null) {
    setFile(next)
    setProbeDims(null)
    setDuration(0)
    setScrubTime(null)
    setResult(null)
    setError('')
    setProof('')
  }

  function acceptLogo(next: File | null) {
    setLogoFile(next)
    setLogoReady(false)
    const old = logoUrlRef.current
    if (old) {
      URL.revokeObjectURL(old)
      logoUrlRef.current = ''
    }
    logoRef.current = null
    setLogoVersion((v) => v + 1)
    if (!next) return
    const url = URL.createObjectURL(next)
    const img = new Image()
    img.onload = () => {
      const stale = logoUrlRef.current
      logoUrlRef.current = url
      logoRef.current = img
      setLogoReady(true)
      setLogoVersion((v) => v + 1)
      if (stale) URL.revokeObjectURL(stale)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('That image could not be decoded in this tab — try a PNG or JPEG.')
    }
    img.src = url
  }

  // Revoke the logo's object URL when the tool unmounts.
  useEffect(() => {
    return () => {
      if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current)
    }
  }, [])

  // Proof BEFORE encode: grab a real frame from the file, composite the
  // stamp over it exactly as the wm.png will be drawn, and show it. Deferred
  // timeout + cancelled flag; re-runs whenever the file, the scrub position
  // or any stamp setting changes.
  useEffect(() => {
    if (!file || !probeDims) return
    let cancelled = false
    const t = window.setTimeout(() => {
      const at = scrubTime ?? Math.max(0, duration / 2)
      void (async () => {
        try {
          const frame = await grabFrame(file, at)
          const img = await loadImage(frame.dataUrl)
          if (cancelled) return
          const canvas = document.createElement('canvas')
          canvas.width = probeDims.width
          canvas.height = probeDims.height
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.drawImage(img, 0, 0, probeDims.width, probeDims.height)
          drawStamp(ctx, probeDims.width, probeDims.height, {
            mode,
            text,
            sizePct,
            color,
            opacity,
            position,
            marginPct,
            logoWidthPct,
            logo: logoRef.current,
          })
          const next = canvas.toDataURL('image/jpeg', 0.85)
          if (!cancelled) setProof(next)
        } catch {
          if (!cancelled) setProof('')
        }
      })()
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(t)
    }
  }, [file, probeDims, scrubTime, duration, logoVersion, mode, text, sizePct, color, opacity, position, marginPct, logoWidthPct])

  async function run() {
    if (!file || busy) return
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`That video is ${formatBytes(file.size)} — ${MAX_INPUT_LINE}`)
      return
    }
    if (!probeDims || probeDims.width === 0) {
      setError('Still reading the video dimensions — try again once the preview loads.')
      return
    }
    if (mode === 'text' && !text.trim()) {
      setError('Type the watermark text first.')
      return
    }
    if (mode === 'logo' && !logoRef.current) {
      setError('Choose a logo image first.')
      return
    }
    const stamp = buildStampCanvas(probeDims.width, probeDims.height, {
      mode,
      text,
      sizePct,
      color,
      opacity,
      position,
      marginPct,
      logoWidthPct,
      logo: logoRef.current,
    })
    if (!stamp) {
      setError('The stamp canvas was unavailable in this tab.')
      return
    }
    setError('')
    setResult(null)
    setBusy(true)
    setProgress(0)
    setEngineStatus('loading')
    try {
      let wmBytes: Uint8Array
      try {
        wmBytes = await canvasToBytes(stamp)
      } catch {
        setError('The stamp PNG could not be written in this tab.')
        return
      }
      try {
        await getEngine()
      } catch (e) {
        setEngineStatus('error')
        const msg = e instanceof Error ? e.message : 'engine failed to load'
        setError(`${msg}. Reload the page and try again — the engine loads once, then comes from cache.`)
        return
      }
      setEngineStatus('ready')
      const input = inputName(file)
      const output = 'output.mp4'
      const args = [
        '-i', input,
        '-i', 'wm.png',
        '-filter_complex', '[0:v][1:v]overlay=0:0',
        '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
        '-c:a', 'copy',
        '-movflags', '+faststart',
        output,
      ]
      const res = await runFfmpeg({
        files: [
          { name: input, bytes: new Uint8Array(await file.arrayBuffer()) },
          { name: 'wm.png', bytes: wmBytes },
        ],
        args,
        outputName: output,
        mime: 'video/mp4',
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: `${file.name.replace(/\.[^.]+$/, '') || 'video'}-watermarked.mp4`,
        note: 'The stamp is baked into the picture (x264 CRF 20) — not removable afterwards. Audio was copied untouched.',
      })
    } catch (e) {
      if (consumeCancelled()) {
        setEngineStatus('idle')
        setError('Canceled — the engine reloads on the next run.')
      } else {
        setError(e instanceof Error ? e.message : 'processing failed')
      }
    } finally {
      setBusy(false)
    }
  }

  const proofVisible =
    proof.length > 0 && (mode === 'text' ? text.trim().length > 0 : logoReady)

  return (
    <div className="flex flex-col gap-4" data-testid="video-watermark-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-watermark-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to watermark"
          hint="Text or a logo, stamped on this device — proof frame before the encode"
        />

        <VideoProbe
          file={file}
          testId="video-watermark-probe"
          onMeta={(m) => {
            setProbeDims({ width: m.width, height: m.height })
            setDuration(m.duration)
          }}
          onScrub={(t) => setScrubTime(t)}
        />

        <div>
          <Label>Stamp type</Label>
          <div className="mt-2 flex gap-1.5 rounded-lg border bg-muted/40 p-1 w-fit" role="group" aria-label="Stamp type">
            <button
              type="button"
              aria-pressed={mode === 'text'}
              onClick={() => set({ mode: 'text' })}
              data-testid="video-watermark-mode-text"
              className={
                mode === 'text'
                  ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                  : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
              }
            >
              Text
            </button>
            <button
              type="button"
              aria-pressed={mode === 'logo'}
              onClick={() => set({ mode: 'logo' })}
              data-testid="video-watermark-mode-logo"
              className={
                mode === 'logo'
                  ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                  : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
              }
            >
              Logo
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {mode === 'text' ? (
            <div className="flex flex-col gap-3">
              <div>
                <Label htmlFor="video-watermark-text">Text</Label>
                <Input
                  id="video-watermark-text"
                  type="text"
                  value={text}
                  onChange={(e) => set({ text: e.target.value })}
                  placeholder="Your name or brand"
                  className="mt-2"
                  aria-label="Watermark text"
                  data-testid="video-watermark-text"
                />
              </div>
              <div>
                <Label htmlFor="video-watermark-size">Size — {sizePct}% of video height</Label>
                <input
                  id="video-watermark-size"
                  type="range"
                  min={3}
                  max={20}
                  step={1}
                  value={sizePct}
                  onChange={(e) => set({ sizePct: Number(e.target.value) })}
                  className="mt-3 w-full accent-primary"
                  aria-label="Text size as percent of video height, 3 to 20"
                  data-testid="video-watermark-size"
                />
              </div>
              <div>
                <Label>Color</Label>
                <div className="mt-2 flex gap-1.5 rounded-lg border bg-muted/40 p-1 w-fit" role="group" aria-label="Text color">
                  <button
                    type="button"
                    aria-pressed={color === 'white'}
                    onClick={() => set({ color: 'white' })}
                    data-testid="video-watermark-color-white"
                    className={
                      color === 'white'
                        ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                        : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                    }
                  >
                    White
                  </button>
                  <button
                    type="button"
                    aria-pressed={color === 'black'}
                    onClick={() => set({ color: 'black' })}
                    data-testid="video-watermark-color-black"
                    className={
                      color === 'black'
                        ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                        : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                    }
                  >
                    Black
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <Label htmlFor="video-watermark-logo">Logo image (PNG keeps transparency)</Label>
                <Input
                  id="video-watermark-logo"
                  type="file"
                  accept="image/*"
                  onChange={(e) => acceptLogo(e.target.files?.[0] ?? null)}
                  className="mt-2 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:text-sm"
                  aria-label="Pick a logo image"
                  data-testid="video-watermark-logo"
                />
                {logoFile && (
                  <p className="mt-1.5 text-xs text-muted-foreground" data-testid="video-watermark-logo-name">
                    {logoFile.name} — {formatBytes(logoFile.size)}
                    {logoReady ? ' — ready' : ' — decoding…'}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="video-watermark-logow">Width — {logoWidthPct}% of video width</Label>
                <input
                  id="video-watermark-logow"
                  type="range"
                  min={5}
                  max={40}
                  step={1}
                  value={logoWidthPct}
                  onChange={(e) => set({ logoWidthPct: Number(e.target.value) })}
                  className="mt-3 w-full accent-primary"
                  aria-label="Logo width as percent of video width, 5 to 40"
                  data-testid="video-watermark-logow"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <div>
              <Label htmlFor="video-watermark-opacity">Opacity — {opacity}%</Label>
              <input
                id="video-watermark-opacity"
                type="range"
                min={20}
                max={100}
                step={1}
                value={opacity}
                onChange={(e) => set({ opacity: Number(e.target.value) })}
                className="mt-3 w-full accent-primary"
                aria-label="Stamp opacity, 20 to 100 percent"
                data-testid="video-watermark-opacity"
              />
            </div>
            <div>
              <Label htmlFor="video-watermark-margin">Margin — {marginPct}%</Label>
              <input
                id="video-watermark-margin"
                type="range"
                min={2}
                max={15}
                step={1}
                value={marginPct}
                onChange={(e) => set({ marginPct: Number(e.target.value) })}
                className="mt-3 w-full accent-primary"
                aria-label="Margin from the edges as percent of the shorter side, 2 to 15"
                data-testid="video-watermark-margin"
              />
            </div>
            <div>
              <Label>Position</Label>
              <div
                className="mt-2 grid w-fit grid-cols-3 gap-1 rounded-lg border bg-muted/40 p-1"
                role="group"
                aria-label="Stamp position on the video"
              >
                {POSITIONS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={position === p.id}
                    aria-label={p.label}
                    title={p.label}
                    onClick={() => set({ position: p.id })}
                    data-testid={`video-watermark-pos-${p.id}`}
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-md',
                      position === p.id
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-background hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'block rounded-full',
                        position === p.id ? 'h-4 w-4 bg-primary-foreground' : 'h-3 w-3 bg-current',
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {proofVisible && (
          <div role="status" className="flex flex-col gap-1.5" data-testid="video-watermark-proof">
            {/* canvas proof data URL rendered inline — not a served image */}
            <img
              src={proof}
              alt="Proof frame with the watermark composited"
              className="max-h-80 w-auto self-start rounded-lg border bg-black"
              data-testid="video-watermark-proof-image"
            />
            <p className="text-xs text-muted-foreground">
              Proof frame — what the stamp will look like, rendered from your file. Scrub the probe to proof another moment.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void run()}
            disabled={!file || busy}
            data-testid="video-watermark-run"
            className="min-h-[44px]"
          >
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Stamping…' : 'Stamp the video'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-watermark-cancel">
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Stamp className="h-3.5 w-3.5" aria-hidden="true" /> Re-encode at CRF 20 — the stamp becomes part of the picture; audio is copied.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Stamping" />}
      {error && <FfmpegAlert message={error} testId="video-watermark-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-watermark-result"
        />
      )}

      <PrivacyStrip detail="Stamping runs on your CPU in this tab via ffmpeg.wasm — the video and the logo never upload, only the text, size, opacity, position and margin choices are stored (sow-videowatermark-settings-v1, never the logo file), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoWatermarkTool
