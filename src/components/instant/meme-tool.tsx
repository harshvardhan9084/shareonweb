'use client'

// Meme maker — classic top/bottom captions drawn over an image on a local
// canvas: multi-line caption boxes (Enter starts a new stacked line), a font
// choice (Impact, Hanken Grotesk, monospace), an outline stroke width and a
// per-block size in % of image height, all in the classic white-fill /
// black-stroke style. The tool opens with a generated, clearly watermarked
// sample scene (built on this device with the canvas 2D API) so the first
// viewport already shows a real meme before any upload; the PNG export never
// leaves the tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Eraser, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const CAPTION_MARGIN = 14

/** The three caption fonts behind the Font select. */
type MemeFont = 'impact' | 'hanken' | 'mono'

/** Font stacks for the caption styles, with weights that read at meme sizes:
 *  heavy Impact for the classic look, bold Hanken Grotesk as the clean sans,
 *  bold monospace for the code-caption look. */
function fontCss(font: MemeFont, px: number): string {
  if (font === 'hanken') return `800 ${px}px "Hanken Grotesk", system-ui, sans-serif`
  if (font === 'mono') return `700 ${px}px ui-monospace, monospace`
  return `900 ${px}px Impact, Haettenschweiler, "Arial Black", sans-serif`
}

/** Guard a numeric setting against a hand-edited storage entry: anything
 *  non-finite or off-range falls back to the given default. */
function clampNumber(v: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
}

/** Caption style settings that persist under sow-meme-settings-v1. The image
 *  is the payload and never persists; the captions are template text, so they
 *  ride along (same doctrine as the watermark's text line). Sizes are
 *  percentages of canvas height so every aspect ratio keeps classic
 *  proportions; stroke is an absolute pixel width. */
interface MemeSettings {
  top: string
  bottom: string
  upper: boolean
  font: MemeFont
  stroke: number
  sizeTop: number
  sizeBottom: number
}

const DEFAULTS: MemeSettings = {
  top: 'TOP TEXT',
  bottom: 'BOTTOM TEXT',
  upper: true,
  font: 'impact',
  stroke: 6,
  sizeTop: 8,
  sizeBottom: 8,
}

/** Filesystem-safe slug of a caption, for the download name ('' when blank). */
function slugify(v: string): string {
  return v
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
}

// Canvas sizing: fit the photo by width, 400–800px, aspect preserved; tiny
// images are upscaled so captions stay legible, and extreme portrait ratios
// are capped so the canvas never becomes a memory hazard.
const MAX_CANVAS_W = 800
const MIN_CANVAS_W = 400
const MAX_CANVAS_H = 1600

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
  ctx.beginPath()
  ctx.ellipse(x, y, 46 * s, 19 * s, 0, 0, Math.PI * 2)
  ctx.ellipse(x - 36 * s, y + 7 * s, 28 * s, 14 * s, 0, 0, Math.PI * 2)
  ctx.ellipse(x + 38 * s, y + 5 * s, 30 * s, 15 * s, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, baseY: number, s: number): void {
  const h = 52 * s
  const halfW = 20 * s
  ctx.fillStyle = '#065f46'
  ctx.beginPath()
  ctx.moveTo(x, baseY - h)
  ctx.lineTo(x - halfW, baseY)
  ctx.lineTo(x + halfW, baseY)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#78350f'
  ctx.fillRect(x - 4 * s, baseY, 8 * s, 14 * s)
}

/** The demo scene: warm sunset sky, sun, clouds, hills, trees — and a big
 *  diagonal "SAMPLE IMAGE" watermark so nobody mistakes it for a photo. */
function drawSampleScene(canvas: HTMLCanvasElement): boolean {
  canvas.width = 800
  canvas.height = 600
  const ctx = canvas.getContext('2d')
  if (!ctx) return false

  const sky = ctx.createLinearGradient(0, 0, 0, 600)
  sky.addColorStop(0, '#fef3c7')
  sky.addColorStop(0.5, '#fdba74')
  sky.addColorStop(1, '#fb7185')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 800, 600)

  const glow = ctx.createRadialGradient(600, 160, 20, 600, 160, 180)
  glow.addColorStop(0, 'rgba(255, 251, 235, 0.9)')
  glow.addColorStop(1, 'rgba(255, 251, 235, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 800, 600)

  ctx.fillStyle = '#f97316'
  ctx.beginPath()
  ctx.arc(600, 160, 58, 0, Math.PI * 2)
  ctx.fill()

  drawCloud(ctx, 150, 110, 1)
  drawCloud(ctx, 400, 80, 0.75)
  drawCloud(ctx, 690, 260, 0.6)

  ctx.fillStyle = '#34d399'
  ctx.beginPath()
  ctx.arc(150, 700, 380, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#10b981'
  ctx.beginPath()
  ctx.arc(660, 760, 430, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#059669'
  ctx.beginPath()
  ctx.arc(400, 1030, 540, 0, Math.PI * 2)
  ctx.fill()

  drawTree(ctx, 170, 548, 1)
  drawTree(ctx, 265, 512, 0.8)
  drawTree(ctx, 600, 534, 0.9)
  ctx.fillStyle = '#a8a29e'
  ctx.beginPath()
  ctx.ellipse(330, 588, 26, 11, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d6d3d1'
  ctx.beginPath()
  ctx.ellipse(452, 572, 17, 8, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.translate(400, 300)
  ctx.rotate(-0.35)
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
  ctx.font = '700 64px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('SAMPLE IMAGE', 0, 0)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.font = '600 18px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('generated on this device — not a photo', 0, 34)
  ctx.restore()

  return true
}

/** Empty state — shown only when no image has been adopted yet. */
function drawPlaceholder(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
  if (canvas.width !== 800 || canvas.height !== 450) {
    canvas.width = 800
    canvas.height = 450
  } else {
    ctx.clearRect(0, 0, 800, 450)
  }
  ctx.fillStyle = '#fafaf9'
  ctx.fillRect(0, 0, 800, 450)
  ctx.strokeStyle = '#d6d3d1'
  ctx.setLineDash([10, 8])
  ctx.lineWidth = 2
  ctx.strokeRect(18, 18, 764, 414)
  ctx.setLineDash([])
  ctx.textAlign = 'center'
  ctx.fillStyle = '#a8a29e'
  ctx.font = '600 24px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Drop an image or load the sample to start', 400, 214)
  ctx.fillStyle = '#d6d3d1'
  ctx.font = '400 15px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Captions draw live — nothing leaves this tab', 400, 244)
}

/** Split a caption into at most 2 lines: break at the space whose two halves
 *  are closest in measured width (the midpoint rule). A single unbroken word
 *  that exceeds the width cannot wrap — it is drawn as-is rather than
 *  clipped, which reads honestly on the canvas. */
function wrapCaption(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return []
  if (ctx.measureText(text).width <= maxWidth) return [text]
  const words = text.split(' ')
  if (words.length < 2) return [text]
  let best: string[] | null = null
  let bestDiff = Number.POSITIVE_INFINITY
  for (let i = 1; i < words.length; i++) {
    const left = words.slice(0, i).join(' ')
    const right = words.slice(i).join(' ')
    const diff = Math.abs(ctx.measureText(left).width - ctx.measureText(right).width)
    if (diff < bestDiff) {
      bestDiff = diff
      best = [left, right]
    }
  }
  return best ?? [text]
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  raw: string,
  where: 'top' | 'bottom',
  px: number,
  stroke: number,
  font: MemeFont,
  canvasW: number,
  canvasH: number,
): void {
  // Each row of the caption box draws as its own stacked line; a blank row
  // keeps its slot so the spacing the user typed survives. A row wider than
  // the canvas still wraps through the midpoint rule in wrapCaption.
  const parts = raw.split('\n').map((line) => line.trim())
  if (parts.every((p) => p === '')) return
  ctx.font = fontCss(font, px)
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  ctx.miterLimit = 2
  ctx.lineWidth = stroke
  ctx.strokeStyle = '#000000'
  ctx.fillStyle = '#ffffff'
  const maxWidth = canvasW - CAPTION_MARGIN * 2
  const lines = parts.flatMap((p) => (p ? wrapCaption(ctx, p, maxWidth) : ['']))
  const lineHeight = Math.round(px * 1.15)
  lines.forEach((line, i) => {
    if (!line) return
    const baseline =
      where === 'top'
        ? CAPTION_MARGIN + px + i * lineHeight
        : canvasH - CAPTION_MARGIN - (lines.length - 1 - i) * lineHeight
    if (stroke > 0) ctx.strokeText(line, canvasW / 2, baseline)
    ctx.fillText(line, canvasW / 2, baseline)
  })
}

export function MemeTool() {
  // Settings memory (sow-meme-settings-v1): captions and caption style
  // restore on reopen. The image itself never persists — it is the payload.
  const [settings, set, { reset: resetSettings }] = useToolSettings<MemeSettings>('meme', DEFAULTS)
  const { top, bottom, upper } = settings
  // A hand-edited storage entry must not crash the controls: unknown fonts
  // fall back to Impact and numbers are clamped into their slider ranges
  // (same guard style as the OCR tool's language chips).
  const font: MemeFont = settings.font === 'hanken' || settings.font === 'mono' ? settings.font : 'impact'
  const stroke = clampNumber(settings.stroke, 0, 8, DEFAULTS.stroke)
  const sizeTop = clampNumber(settings.sizeTop, 6, 20, DEFAULTS.sizeTop)
  const sizeBottom = clampNumber(settings.sizeBottom, 6, 20, DEFAULTS.sizeBottom)
  // The decoded image lives in a ref; this counter only signals "redraw".
  const [imageVersion, setImageVersion] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  const loadSeqRef = useRef(0)

  const hasImage = imageVersion > 0

  const adoptImage = useCallback((img: HTMLImageElement, url: string | null) => {
    imgRef.current = img
    // Revoke the previously tracked object URL only after the new image is
    // live, so the current render never points at a revoked URL.
    if (objectUrlRef.current && objectUrlRef.current !== url) {
      URL.revokeObjectURL(objectUrlRef.current)
    }
    objectUrlRef.current = url
    setImageVersion((v) => v + 1)
  }, [])

  const loadSampleImage = useCallback(() => {
    // Generated fully on the client — a data URL, so there is no object URL
    // to track or revoke. No state is set synchronously here: adoption and
    // error reporting both go through async callbacks (also what lets this
    // run directly inside the mount effect).
    const stage = document.createElement('canvas')
    const img = new Image()
    const seq = ++loadSeqRef.current
    img.onload = () => {
      if (loadSeqRef.current !== seq) return
      adoptImage(img, null)
      setError(null)
    }
    if (!drawSampleScene(stage)) {
      setTimeout(() => {
        if (loadSeqRef.current === seq) setError('Canvas is unavailable in this browser.')
      }, 0)
      return
    }
    img.src = stage.toDataURL('image/png')
  }, [adoptImage])

  // First viewport: adopt the sample immediately so the canvas shows a real
  // meme before any upload. Cleanup invalidates in-flight decodes and
  // releases the tracked object URL.
  useEffect(() => {
    loadSampleImage()
    return () => {
      loadSeqRef.current += 1
      imgRef.current = null
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [loadSampleImage])

  const onFiles = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      if (!file.type.startsWith('image/') && !/\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(file.name)) {
        setError('That file does not look like an image — drop a PNG, JPG, WebP or GIF.')
        return
      }
      const url = URL.createObjectURL(file)
      const img = new Image()
      const seq = ++loadSeqRef.current
      img.onload = () => {
        if (loadSeqRef.current !== seq) {
          URL.revokeObjectURL(url) // superseded by a newer load mid-flight
          return
        }
        adoptImage(img, url)
        setError(null)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        if (loadSeqRef.current === seq) {
          setError('That image could not be decoded on this device.')
        }
      }
      img.src = url
    },
    [adoptImage],
  )

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const img = imgRef.current
    if (!img || !img.complete || img.naturalWidth === 0) {
      drawPlaceholder(canvas, ctx)
      return
    }
    const w = img.naturalWidth
    const h = img.naturalHeight
    let cw = Math.min(MAX_CANVAS_W, Math.max(MIN_CANVAS_W, w))
    let ch = Math.round((h / w) * cw)
    if (ch > MAX_CANVAS_H) {
      ch = MAX_CANVAS_H
      cw = Math.max(1, Math.round((w / h) * ch))
    }
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
    } else {
      ctx.clearRect(0, 0, cw, ch)
    }
    ctx.drawImage(img, 0, 0, cw, ch)
    const caption = (raw: string) => (upper ? raw.toUpperCase() : raw)
    // Per-block sizes are % of canvas height, so proportions hold on every
    // aspect ratio (the old fixed 48px default on the 600px-tall sample
    // scene is exactly 8%).
    drawCaption(ctx, caption(top), 'top', Math.round((sizeTop / 100) * ch), stroke, font, cw, ch)
    drawCaption(ctx, caption(bottom), 'bottom', Math.round((sizeBottom / 100) * ch), stroke, font, cw, ch)
  }, [top, bottom, upper, font, stroke, sizeTop, sizeBottom])

  useEffect(() => {
    redraw()
  }, [imageVersion, redraw])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !hasImage) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${['meme', slugify(top), slugify(bottom)].filter(Boolean).join('-')}.png`)
      else toast.error('Could not encode the image — try again.')
    }, 'image/png')
  }, [hasImage, top, bottom])

  return (
    <div className="space-y-4">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <DropZone
            onFiles={onFiles}
            accept="image/*"
            multiple={false}
            title="Drop an image for the meme"
            hint="PNG, JPG, WebP or GIF — decoded and drawn in this tab"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={loadSampleImage}>
              <Sparkles className="size-3.5" aria-hidden="true" /> Load a sample image
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={resetSettings}>
              <Eraser className="size-3.5" aria-hidden="true" /> Clear captions
            </Button>
            <span className="text-xs text-muted-foreground">
              The canvas opens with a generated sample (watermarked “SAMPLE IMAGE”) so you can try captions right away.
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="meme-top">Top caption</Label>
              <Textarea
                id="meme-top"
                data-testid="meme-text-top"
                aria-label="Top caption"
                value={top}
                onChange={(e) => set({ top: e.target.value })}
                placeholder="TOP TEXT"
                rows={2}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="meme-bottom">Bottom caption</Label>
              <Textarea
                id="meme-bottom"
                data-testid="meme-text-bottom"
                aria-label="Bottom caption"
                value={bottom}
                onChange={(e) => set({ bottom: e.target.value })}
                placeholder="BOTTOM TEXT"
                rows={2}
                className="mt-2"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="meme-font">Font</Label>
              <select
                id="meme-font"
                data-testid="meme-font"
                className="mt-2 h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={font}
                onChange={(e) => set({ font: e.target.value as MemeFont })}
              >
                <option value="impact">Impact (classic meme)</option>
                <option value="hanken">Hanken Grotesk (clean sans)</option>
                <option value="mono">Monospace</option>
              </select>
            </div>
            <div>
              <Label htmlFor="meme-stroke">Stroke width — {stroke}px (0 removes the outline)</Label>
              <Slider
                id="meme-stroke"
                data-testid="meme-stroke"
                min={0}
                max={8}
                step={1}
                value={[stroke]}
                onValueChange={([v]) => set({ stroke: v })}
                className="mt-3"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="meme-size-top">Top size — {sizeTop}% of height</Label>
              <Slider
                id="meme-size-top"
                data-testid="meme-size-top"
                min={6}
                max={20}
                step={1}
                value={[sizeTop]}
                onValueChange={([v]) => set({ sizeTop: v })}
                className="mt-3"
              />
            </div>
            <div>
              <Label htmlFor="meme-size-bottom">Bottom size — {sizeBottom}% of height</Label>
              <Slider
                id="meme-size-bottom"
                data-testid="meme-size-bottom"
                min={6}
                max={20}
                step={1}
                value={[sizeBottom]}
                onValueChange={([v]) => set({ sizeBottom: v })}
                className="mt-3"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm">
            <Switch checked={upper} onCheckedChange={(v) => set({ upper: v })} aria-label="Auto-uppercase captions" />
            <span>Auto-uppercase</span>
          </label>

          <p className="text-xs text-muted-foreground">
            Each caption row draws as its own stacked line — press Enter for a new line (line height is 1.15× the
            font size). A row wider than the canvas wraps at the space nearest the measured midpoint; a single
            unbroken word wider than the canvas is drawn as-is rather than clipped.
          </p>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <div className="rounded-xl border bg-card p-4">
          <div className="overflow-x-auto rounded-lg bg-[repeating-conic-gradient(#e5e5e5_0%_25%,white_0%_50%)] bg-[length:16px_16px] p-2">
            <canvas ref={canvasRef} data-testid="meme-canvas" aria-label="Meme preview" className="block" />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {hasImage ? 'Live preview — every keystroke redraws the canvas.' : 'Load an image or the sample to enable the download.'}
            </p>
            <Button type="button" size="sm" onClick={downloadPng} disabled={!hasImage}>
              <Download className="size-4" aria-hidden="true" /> Download PNG
            </Button>
          </div>
        </div>
      </div>

      <PrivacyStrip detail="Your image and captions stay in this tab: the canvas is drawn locally and the PNG is built by your own browser — nothing is uploaded, and even the sample image is generated on your device. Your caption style stays in this browser (sow-meme-settings-v1); your image never does." />
    </div>
  )
}
