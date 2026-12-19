'use client'

// PDF Watermark — stamp text or a logo over every page of a PDF, the classic
// DRAFT / CONFIDENTIAL / company-logo pass. The preview is the user's own
// first page rendered by pdf.js onto a canvas, with the stamp drawn at the
// exact spots pdf-lib will write: the overlay positions come from the same
// center-and-rotation math the export runs, scaled by previewWidth /
// pageWidthInPoints, so single and tiled layouts are both checkable before
// export. pdf-lib embeds Helvetica Bold for text and the PNG/JPEG itself for
// a logo, draws with opacity and rotation, and saves a fresh copy; the input
// file is never modified. Both engines run inside this tab; there is no
// upload code on the page.
//
// Honesty edges, stated on the page: standard PDF fonts write Latin text
// only, so a stamp carrying characters outside WinAnsi is refused with the
// character named (a PNG logo of the wording is the workaround); a logo that
// is neither a PNG nor a JPEG is refused by its magic bytes; encrypted files
// are refused the way the other PDF tools refuse them.
//
// Hydration doctrine: the SSR render is the idle drop panel; nothing reads
// until a file arrives. The color chips and the color picker stamp document
// CONTENT (what the PDF itself carries), not interface chrome, so their
// values are the honest exception to the no-color-literals rule.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Download, Loader2, Stamp, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { fileToPdfData, getPdfjs, pdfToBlob } from '@/lib/pdf-loader'
import { cn } from '@/lib/utils'

type StampMode = 'text' | 'logo'
type Layout = 'single' | 'tile'
type HPos = 'left' | 'center' | 'right'
type VPos = 'top' | 'center' | 'bottom'

interface PdfWatermarkSettings {
  mode: StampMode
  text: string
  /** Stamp size in points, as typed. */
  size: string
  /** Document-content color as typed into the picker or a chip. */
  color: string
  /** Opacity percent, as typed (5 to 100). */
  opacity: string
  /** Single centered stamp, or repeated across the page. */
  layout: Layout
  /** Rotation in degrees, 0 to 90; the classic diagonal is 45. */
  angle: string
  /** Horizontal anchor for the single stamp. */
  hPos: HPos
  /** Vertical anchor for the single stamp. */
  vPos: VPos
  /** Margin from the page edge, in points (as typed). */
  margin: string
  /** Tile spacing as a percent of the stamp box (as typed). */
  spacing: string
  /** Logo width as a percent of page width (as typed). */
  logoScale: string
  /** Leave page 1, the cover, unstamped. */
  skipFirst: boolean
  /** Stamp only the first N pages; empty or 0 = every page. */
  cap: string
}

const DEFAULTS: PdfWatermarkSettings = {
  mode: 'text',
  text: 'CONFIDENTIAL',
  size: '60',
  color: '#808080',
  opacity: '30',
  layout: 'single',
  angle: '45',
  hPos: 'center',
  vPos: 'center',
  margin: '36',
  spacing: '80',
  logoScale: '25',
  skipFirst: false,
  cap: '',
}

// The content color presets: what a stamp can legitimately say on a page.
const COLOR_PRESETS: Array<{ name: string; value: string }> = [
  { name: 'Grey', value: '#808080' },
  { name: 'Black', value: '#000000' },
  { name: 'White', value: '#ffffff' },
  { name: 'Red', value: '#c0392b' },
]

const PREVIEW_WIDTH = 640
const PREVIEW_MAX_HEIGHT = 800
const PDF_CAP_BYTES = 100 * 1024 ** 2
const LOGO_CAP_BYTES = 8 * 1024 ** 2
/** The tile preview renders at most this many stamps; the export draws the
 *  full grid but the preview cap keeps the DOM sane. */
const PREVIEW_STAMP_CAP = 120

function parseBounded(raw: string, fallback: number, min: number, max: number): number {
  const n = Number(raw.trim())
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return { r: 0.5, g: 0.5, b: 0.5 }
  const int = parseInt(m[1], 16)
  return { r: ((int >> 16) & 255) / 255, g: ((int >> 8) & 255) / 255, b: (int & 255) / 255 }
}

/** The rotated bounding box of a stamp of unrotated size w x h at angle
 *  degrees. Shared by the export math and the preview overlay. */
function rotatedBox(w: number, h: number, deg: number): { bw: number; bh: number } {
  const rad = (deg * Math.PI) / 180
  const cos = Math.abs(Math.cos(rad))
  const sin = Math.abs(Math.sin(rad))
  return { bw: w * cos + h * sin, bh: w * sin + h * cos }
}

/** The anchor pdf-lib needs so a stamp of box w x h rotated by deg about its
 *  own box corner lands with the box CENTER at (cx, cy). Inverse of
 *  center = anchor + R(deg) . (w/2, h/2). */
function anchorForCenter(cx: number, cy: number, w: number, h: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return {
    x: cx - ((w / 2) * cos - (h / 2) * sin),
    y: cy - ((w / 2) * sin + (h / 2) * cos),
  }
}

/** Every stamp center on one page: a single anchored stamp, or the tile grid
 *  that covers the page with the rotated box plus its spacing. Shared by the
 *  export math and the preview overlay so both draw the same picture. */
function stampCenters(pageW: number, pageH: number, bw: number, bh: number, layout: Layout, hPos: HPos, vPos: VPos, margin: number, spacing: number): Array<{ x: number; y: number }> {
  if (layout === 'single') {
    const cx = hPos === 'left' ? margin + bw / 2 : hPos === 'right' ? pageW - margin - bw / 2 : pageW / 2
    const cy = vPos === 'bottom' ? margin + bh / 2 : vPos === 'top' ? pageH - margin - bh / 2 : pageH / 2
    return [{ x: cx, y: cy }]
  }
  const gap = (spacing / 100) * Math.max(bw, bh)
  const cellW = bw + gap
  const cellH = bh + gap
  const cols = Math.max(1, Math.ceil((pageW + bw) / cellW) + 1)
  const rows = Math.max(1, Math.ceil((pageH + bh) / cellH) + 1)
  const out: Array<{ x: number; y: number }> = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out.push({ x: c * cellW - bw / 2 + cellW / 2, y: r * cellH - bh / 2 + cellH / 2 })
    }
  }
  return out
}

function describeExportError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  if (/encrypt/i.test(msg)) {
    return 'This PDF is encrypted; stamping needs an unlocked file. Remove the password with your desktop PDF app first, then try again.'
  }
  const win = /WinAnsi cannot encode "([^"]*)" \(0x([0-9A-Fa-f]+)\)/.exec(msg)
  if (win) {
    return `The standard PDF fonts write Latin text only, and the stamp carries “${win[1]}” (U+${win[2].toUpperCase()}), which has no form in them. Use Latin text for the stamp, or stamp a PNG logo of the wording instead.`
  }
  return `Could not stamp this PDF: ${msg}`
}

/** Sniff the logo by magic bytes, the file-type discipline: pdf-lib needs to
 *  know which decoder to use, and the page needs to name the refusal. */
function sniffImage(bytes: Uint8Array): 'png' | 'jpeg' | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png'
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg'
  return null
}

interface PreviewDims {
  w: number
  h: number
  pageW: number
  pageH: number
}

interface Stamp {
  kind: 'text' | 'logo'
  content: string
  w: number
  h: number
}

export function PdfWatermarkTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [dims, setDims] = useState<PreviewDims | null>(null)
  const [logo, setLogo] = useState<{ file: File; url: string; kind: 'png' | 'jpeg'; bytes: Uint8Array; width: number; height: number } | null>(null)
  const [logoError, setLogoError] = useState('')
  const [stampBusy, setStampBusy] = useState(false)
  const [stampError, setStampError] = useState('')
  const [stampNote, setStampNote] = useState('')
  // Settings memory (sow-pdf-watermark-settings-v1): the control panel
  // persists, another run never re-enters it. The PDF and the logo never
  // persist: they live in this state alone.
  const [settings, set] = useToolSettings<PdfWatermarkSettings>('pdf-watermark', DEFAULTS)
  const { mode, text, size, color, opacity, layout, angle, hPos, vPos, margin, spacing, logoScale, skipFirst, cap: capRaw } = settings
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const previewRun = useRef(0)

  const sizePt = parseBounded(size, 60, 4, 300)
  const opacityFrac = parseBounded(opacity, 30, 5, 100) / 100
  const angleDeg = parseBounded(angle, 45, 0, 90)
  const marginPt = parseBounded(margin, 36, 0, 400)
  const spacingPct = parseBounded(spacing, 80, 0, 300)
  const logoScalePct = parseBounded(logoScale, 25, 2, 80)
  const capTrim = capRaw.trim()
  const cap = capTrim === '' || capTrim === '0' || !Number.isFinite(Number(capTrim))
    ? null
    : Math.max(0, Math.floor(Number(capTrim)))

  const stampedPages = useMemo(() => {
    if (pageCount === 0) return 0
    const total = cap === null ? pageCount : Math.min(cap, pageCount)
    return Math.max(0, total - (skipFirst ? 1 : 0))
  }, [pageCount, cap, skipFirst])

  // The stamp geometry for one A4-ish page: the export computes it per real
  // page (sizes differ inside one PDF), the preview uses the preview's own
  // page box, both through the same two functions above.
  const stamp: Stamp | null = useMemo(() => {
    if (mode === 'text') {
      if (!text.trim()) return null
      return { kind: 'text', content: text, w: 0, h: sizePt }
    }
    if (!logo) return null
    return { kind: 'logo', content: logo.url, w: 0, h: 0 }
  }, [mode, text, sizePt, logo])

  // Render page 1 of the loaded file onto the canvas with pdf.js, once per
  // file; the stamp overlay is pure DOM and updates live with every control.
  useEffect(() => {
    if (!file) return
    const id = ++previewRun.current
    setPreviewBusy(true)
    setPreviewError('')
    setDims(null)
    setPageCount(0)
    void (async () => {
      try {
        const pdfjs = await getPdfjs()
        const data = await fileToPdfData(file)
        const doc = await pdfjs.getDocument({ data }).promise
        if (previewRun.current !== id) { void doc.destroy(); return }
        setPageCount(doc.numPages)
        const page = await doc.getPage(1)
        if (previewRun.current !== id) { void doc.destroy(); return }
        const base = page.getViewport({ scale: 1 })
        const scale = Math.min(PREVIEW_WIDTH / base.width, PREVIEW_MAX_HEIGHT / base.height)
        const vp = page.getViewport({ scale })
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        if (!canvas || !ctx) throw new Error('Canvas is unavailable in this browser')
        canvas.width = Math.ceil(vp.width)
        canvas.height = Math.ceil(vp.height)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvasContext: ctx, viewport: vp }).promise
        if (previewRun.current !== id) { void doc.destroy(); return }
        setDims({ w: canvas.width, h: canvas.height, pageW: base.width, pageH: base.height })
        page.cleanup()
        void doc.destroy()
      } catch (e) {
        if (previewRun.current === id) {
          setPreviewError(e instanceof Error ? e.message : 'The preview could not be rendered from this PDF.')
        }
      } finally {
        if (previewRun.current === id) setPreviewBusy(false)
      }
    })()
    return () => { previewRun.current += 1 }
  }, [file])

  const onFiles = (files: File[]) => {
    const pdf = files.find((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))
    if (!pdf) {
      setPreviewError('That is not a PDF. Drop a .pdf file.')
      return
    }
    if (pdf.size > PDF_CAP_BYTES) {
      setPreviewError(`That PDF is ${formatBytes(pdf.size)}; this page caps at 100 MB per PDF, because pdf.js parses the whole document into this tab. Split the file with a desktop tool first.`)
      return
    }
    setStampError('')
    setStampNote('')
    setFile(pdf)
  }

  const onLogo = async (files: File[]) => {
    const f = files[0]
    if (!f) return
    setLogoError('')
    if (f.size > LOGO_CAP_BYTES) {
      setLogoError(`That image is ${formatBytes(f.size)}; the logo cap is 8 MB, which is far past anything a stamp needs.`)
      return
    }
    try {
      const bytes = new Uint8Array(await f.arrayBuffer())
      const kind = sniffImage(bytes)
      if (!kind) {
        setLogoError('That image is neither a PNG nor a JPEG (the magic bytes say so). Save it as one of the two and drop it again.')
        return
      }
      const url = URL.createObjectURL(f)
      const probe = new Image()
      const loaded = new Promise<void>((resolve, reject) => {
        probe.onload = () => resolve()
        probe.onerror = () => reject(new Error('The browser could not decode the image'))
        probe.src = url
      })
      await loaded
      setLogo((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { file: f, url, kind, bytes, width: probe.naturalWidth, height: probe.naturalHeight }
      })
    } catch {
      setLogoError('The logo could not be read. It may have been moved or the browser refused the read.')
    }
  }

  const reset = () => {
    previewRun.current += 1
    setFile(null)
    setPageCount(0)
    setDims(null)
    setPreviewBusy(false)
    setPreviewError('')
    setStampBusy(false)
    setStampError('')
    setStampNote('')
  }

  // The page-1 overlay: every stamp the export would draw on this page, at
  // the spot pdf-lib will write, scaled by k = preview pixels per PDF point.
  // CSS rotate turns clockwise; the PDF turn is counterclockwise, so the
  // overlay mirrors the angle.
  const k = dims ? dims.w / dims.pageW : 0
  const overlay = useMemo(() => {
    if (!dims || k === 0 || !stamp) return []
    const pageW = dims.pageW
    const pageH = dims.pageH
    const w = mode === 'text' ? estimateTextWidth(stamp.content, sizePt) : (logo ? (logoScalePct / 100) * pageW : 0)
    const h = mode === 'text' ? sizePt : logo ? w * (logo.height / logo.width) : 0
    if (w <= 0 || h <= 0) return []
    const { bw, bh } = rotatedBox(w, h, angleDeg)
    const centers = stampCenters(pageW, pageH, bw, bh, layout, hPos, vPos, marginPt, spacingPct)
    return centers.slice(0, PREVIEW_STAMP_CAP).map((c) => ({
      cx: c.x * k,
      cy: (pageH - c.y) * k,
      angle: angleDeg,
      sizePx: mode === 'text' ? sizePt * k : h * k,
      content: mode === 'text' ? stamp.content : logo!.url,
    }))
  }, [dims, k, stamp, mode, sizePt, logo, logoScalePct, angleDeg, layout, hPos, vPos, marginPt, spacingPct])

  const overlayNote =
    layout === 'tile' && overlay.length >= PREVIEW_STAMP_CAP
      ? `The preview caps at ${PREVIEW_STAMP_CAP} stamps; the export tiles the full page.`
      : ''

  const stampAndDownload = async () => {
    const f = file
    if (!f || stampBusy) return
    if (mode === 'text' && !text.trim()) {
      setStampError('Type the stamp text first; an empty string stamps nothing.')
      return
    }
    if (mode === 'logo' && !logo) {
      setStampError('Drop a PNG or JPEG logo first.')
      return
    }
    if (stampedPages === 0) {
      setStampError('No page gets a stamp with these choices: every page is excluded by the cap and the skip switch.')
      return
    }
    setStampBusy(true)
    setStampError('')
    setStampNote('')
    try {
      const { PDFDocument, StandardFonts, rgb, degrees } = await import('pdf-lib')
      // updateMetadata:false, the family discipline: a watermark must not
      // silently rewrite the document-info dictionary.
      const doc = await PDFDocument.load(await fileToPdfData(f), { updateMetadata: false })
      const font = mode === 'text' ? await doc.embedFont(StandardFonts.HelveticaBold) : null
      const img = mode === 'logo' && logo ? (logo.kind === 'png' ? await doc.embedPng(logo.bytes) : await doc.embedJpg(logo.bytes)) : null
      const { r, g, b } = hexToRgb(color)
      let drawn = 0
      const pages = doc.getPages()
      const total = cap === null ? pages.length : Math.min(cap, pages.length)
      for (let p = 0; p < total; p++) {
        if (skipFirst && p === 0) continue
        const page = pages[p]
        const pageW = page.getWidth()
        const pageH = page.getHeight()
        const w = mode === 'text' && font ? font.widthOfTextAtSize(text, sizePt) : img ? (logoScalePct / 100) * pageW : 0
        const h = mode === 'text' ? sizePt : img ? w * (img.height / img.width) : 0
        if (w <= 0 || h <= 0) continue
        const { bw, bh } = rotatedBox(w, h, angleDeg)
        const centers = stampCenters(pageW, pageH, bw, bh, layout, hPos, vPos, marginPt, spacingPct)
        for (const c of centers) {
          const anchor = anchorForCenter(c.x, c.y, w, h, angleDeg)
          if (mode === 'text' && font) {
            page.drawText(text, {
              x: anchor.x,
              y: anchor.y,
              size: sizePt,
              font,
              color: rgb(r, g, b),
              opacity: opacityFrac,
              rotate: degrees(angleDeg),
            })
          } else if (img) {
            page.drawImage(img, {
              x: anchor.x,
              y: anchor.y,
              width: w,
              height: h,
              opacity: opacityFrac,
              rotate: degrees(angleDeg),
            })
          }
        }
        drawn++
      }
      const out = await doc.save()
      const base = f.name.replace(/\.pdf$/i, '') || 'pdf'
      setStampNote(`Stamped ${drawn} page${drawn === 1 ? '' : 's'} onto a fresh copy; downloading ${base}-watermarked.pdf.`)
      downloadBlob(pdfToBlob(out), `${base}-watermarked.pdf`)
    } catch (e) {
      setStampError(describeExportError(e))
    } finally {
      setStampBusy(false)
    }
  }

  const ready =
    (mode === 'text' ? text.trim() !== '' : logo !== null) &&
    stampedPages > 0

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {!file && (
          <div data-testid="pdf-watermark-dropzone">
            <DropZone
              onFiles={onFiles}
              accept="application/pdf,.pdf"
              multiple={false}
              title="Drop a PDF to stamp a watermark onto it"
              hint="The preview renders your own first page here; pdf-lib writes the stamp, so nothing uploads"
              promise="I'll render page 1 into a preview the moment it lands and draw the stamp exactly where pdf-lib will write it."
              chooseLabel="Choose a PDF"
            />
            {previewError && (
              <p role="status" aria-live="polite" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {previewError}
              </p>
            )}
          </div>
        )}

        {file && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Stamp className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-medium">{file.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {pageCount > 0
                    ? `${pageCount} page${pageCount === 1 ? '' : 's'} · ${formatBytes(file.size)}`
                    : formatBytes(file.size)}
                </span>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={reset}>
                <X className="size-4" aria-hidden="true" /> Choose another PDF
              </Button>
            </div>

            {/* Live preview: the user's own page 1 with every stamp spot
                overlaid, scaled by previewWidth / pageWidthInPoints. */}
            <div className="mt-3 rounded-xl border bg-muted/30 p-3">
              <div className="overflow-x-auto">
                <div
                  data-testid="pdf-watermark-preview"
                  className="relative mx-auto"
                  style={dims ? { width: dims.w } : undefined}
                >
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label="Preview of page 1 of this PDF with the watermark overlaid"
                    className="block rounded-md border"
                  />
                  {overlay.map((s, i) =>
                    s.content && s.sizePx > 0 ? (
                      mode === 'text' ? (
                        <span
                          key={i}
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            left: s.cx,
                            top: s.cy,
                            transform: `translate(-50%, -50%) rotate(${-s.angle}deg)`,
                            fontFamily: 'Helvetica, "Helvetica Neue", Arial, sans-serif',
                            fontWeight: 700,
                            fontSize: `${s.sizePx}px`,
                            lineHeight: 1,
                            whiteSpace: 'nowrap',
                            color,
                            opacity: opacityFrac,
                            pointerEvents: 'none',
                          } as CSSProperties}
                        >
                          {s.content}
                        </span>
                      ) : (
                        <img
                          key={i}
                          src={s.content}
                          alt=""
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            left: s.cx,
                            top: s.cy,
                            transform: `translate(-50%, -50%) rotate(${-s.angle}deg)`,
                            height: `${s.sizePx}px`,
                            opacity: opacityFrac,
                            pointerEvents: 'none',
                          } as CSSProperties}
                        />
                      )
                    ) : null,
                  )}
                </div>
              </div>
              <p role="status" aria-live="polite" className="mt-2 text-xs text-muted-foreground">
                {previewError
                  ? previewError
                  : previewBusy
                    ? 'Rendering the preview from your PDF…'
                    : overlayNote}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {mode === 'text' && !text.trim()
                  ? 'Type the stamp text; the preview overlays it the moment you do.'
                  : mode === 'logo' && !logo
                    ? 'Drop a PNG or JPEG logo below; the preview overlays it the moment you do.'
                    : null}
              </p>
            </div>

            {/* Controls, persisted (sow-pdf-watermark-settings-v1); the
                overlay above follows every change live. */}
            <div className="mt-3 space-y-4 rounded-xl border p-4">
              <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Stamp</p>
                  <RadioGroup
                    value={mode}
                    onValueChange={(v) => set({ mode: v as StampMode })}
                    className="flex gap-4"
                    aria-label="Watermark type: text or logo"
                  >
                    <Label htmlFor="wm-mode-text" className="flex items-center gap-2 text-sm font-normal">
                      <RadioGroupItem value="text" id="wm-mode-text" /> Text
                    </Label>
                    <Label htmlFor="wm-mode-logo" className="flex items-center gap-2 text-sm font-normal">
                      <RadioGroupItem value="logo" id="wm-mode-logo" /> Logo
                    </Label>
                  </RadioGroup>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Layout</p>
                  <RadioGroup
                    value={layout}
                    onValueChange={(v) => set({ layout: v as Layout })}
                    className="flex gap-4"
                    aria-label="Layout: one stamp or a tiled grid"
                  >
                    <Label htmlFor="wm-layout-single" className="flex items-center gap-2 text-sm font-normal">
                      <RadioGroupItem value="single" id="wm-layout-single" /> One stamp
                    </Label>
                    <Label htmlFor="wm-layout-tile" className="flex items-center gap-2 text-sm font-normal">
                      <RadioGroupItem value="tile" id="wm-layout-tile" /> Tiled
                    </Label>
                  </RadioGroup>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wm-angle">Angle (degrees)</Label>
                  <Input
                    id="wm-angle"
                    type="number"
                    min={0}
                    max={90}
                    value={angle}
                    onChange={(e) => set({ angle: e.target.value })}
                    className="h-9 w-24"
                  />
                  <p className="text-xs text-muted-foreground">45 is the classic diagonal.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wm-opacity">Opacity (%)</Label>
                  <Input
                    id="wm-opacity"
                    type="number"
                    min={5}
                    max={100}
                    value={opacity}
                    onChange={(e) => set({ opacity: e.target.value })}
                    className="h-9 w-24"
                  />
                  <p className="text-xs text-muted-foreground">Under 40 keeps the page readable.</p>
                </div>
              </div>

              {mode === 'text' ? (
                <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
                  <div className="min-w-[220px] flex-1 space-y-1.5">
                    <Label htmlFor="wm-text">Stamp text</Label>
                    <Input
                      id="wm-text"
                      data-testid="pdf-watermark-text"
                      value={text}
                      onChange={(e) => set({ text: e.target.value })}
                      placeholder="CONFIDENTIAL"
                      className="h-9"
                    />
                    <p className="text-xs text-muted-foreground">Latin text: the standard PDF fonts carry nothing else.</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wm-size">Text size (pt)</Label>
                    <Input
                      id="wm-size"
                      type="number"
                      min={4}
                      max={300}
                      value={size}
                      onChange={(e) => set({ size: e.target.value })}
                      className="h-9 w-24"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">Color</p>
                    <div className="flex items-center gap-2">
                      {COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          title={preset.name}
                          aria-label={`Stamp color: ${preset.name}`}
                          aria-pressed={color.toLowerCase() === preset.value}
                          onClick={() => set({ color: preset.value })}
                          className={cn(
                            'size-7 rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                            color.toLowerCase() === preset.value ? 'border-foreground' : 'border-border',
                          )}
                          style={{ backgroundColor: preset.value }}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Custom stamp color"
                        value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#808080'}
                        onChange={(e) => set({ color: e.target.value })}
                        className="size-7 cursor-pointer rounded-md border bg-transparent p-0"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    data-testid="pdf-watermark-logo-drop"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      void onLogo(Array.from(e.dataTransfer.files))
                    }}
                    className="rounded-lg border border-dashed p-3"
                  >
                    <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                      <input
                        type="file"
                        accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                        className="sr-only"
                        onChange={(e) => {
                          const files = Array.from(e.target.files ?? [])
                          if (files.length) void onLogo(files)
                          e.target.value = ''
                        }}
                      />
                      {logo ? 'Choose a different logo' : 'Choose a PNG or JPEG logo'}
                    </label>
                  </div>
                  {logoError && (
                    <p role="alert" className="text-[13px] font-medium text-destructive">{logoError}</p>
                  )}
                  {logo && (
                    <div className="flex items-center gap-3">
                      <img src={logo.url} alt={`Logo preview: ${logo.file.name}`} className="size-10 rounded border object-contain" />
                      <span className="text-xs text-muted-foreground">
                        {logo.file.name} · <span className="tabular-nums">{logo.width}×{logo.height}px</span> · {logo.kind === 'png' ? 'PNG' : 'JPEG'}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="wm-logo-scale">Logo width (% of page)</Label>
                      <Input
                        id="wm-logo-scale"
                        type="number"
                        min={2}
                        max={80}
                        value={logoScale}
                        onChange={(e) => set({ logoScale: e.target.value })}
                        className="h-9 w-24"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
                {layout === 'single' && (
                  <>
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground">Horizontal anchor</p>
                      <RadioGroup
                        value={hPos}
                        onValueChange={(v) => set({ hPos: v as HPos })}
                        className="flex gap-4"
                        aria-label="Horizontal stamp anchor"
                      >
                        <Label htmlFor="wm-h-left" className="flex items-center gap-2 text-sm font-normal">
                          <RadioGroupItem value="left" id="wm-h-left" /> Left
                        </Label>
                        <Label htmlFor="wm-h-center" className="flex items-center gap-2 text-sm font-normal">
                          <RadioGroupItem value="center" id="wm-h-center" /> Center
                        </Label>
                        <Label htmlFor="wm-h-right" className="flex items-center gap-2 text-sm font-normal">
                          <RadioGroupItem value="right" id="wm-h-right" /> Right
                        </Label>
                      </RadioGroup>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground">Vertical anchor</p>
                      <RadioGroup
                        value={vPos}
                        onValueChange={(v) => set({ vPos: v as VPos })}
                        className="flex gap-4"
                        aria-label="Vertical stamp anchor"
                      >
                        <Label htmlFor="wm-v-top" className="flex items-center gap-2 text-sm font-normal">
                          <RadioGroupItem value="top" id="wm-v-top" /> Top
                        </Label>
                        <Label htmlFor="wm-v-center" className="flex items-center gap-2 text-sm font-normal">
                          <RadioGroupItem value="center" id="wm-v-center" /> Center
                        </Label>
                        <Label htmlFor="wm-v-bottom" className="flex items-center gap-2 text-sm font-normal">
                          <RadioGroupItem value="bottom" id="wm-v-bottom" /> Bottom
                        </Label>
                      </RadioGroup>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="wm-margin">Margin (pt)</Label>
                      <Input
                        id="wm-margin"
                        type="number"
                        min={0}
                        max={400}
                        value={margin}
                        onChange={(e) => set({ margin: e.target.value })}
                        className="h-9 w-24"
                      />
                      <p className="text-xs text-muted-foreground">Keeps edge stamps inside the page.</p>
                    </div>
                  </>
                )}
                {layout === 'tile' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="wm-spacing">Tile spacing (%)</Label>
                    <Input
                      id="wm-spacing"
                      type="number"
                      min={0}
                      max={300}
                      value={spacing}
                      onChange={(e) => set({ spacing: e.target.value })}
                      className="h-9 w-24"
                    />
                    <p className="text-xs text-muted-foreground">Percent of the stamp box added between tiles.</p>
                  </div>
                )}
                <div className="flex items-center gap-2 self-center">
                  <Switch id="wm-skip-first" checked={skipFirst} onCheckedChange={(v) => set({ skipFirst: v })} />
                  <Label htmlFor="wm-skip-first">Skip first page</Label>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wm-cap">First N pages only</Label>
                  <Input
                    id="wm-cap"
                    type="number"
                    min={0}
                    value={capRaw}
                    placeholder="All pages"
                    onChange={(e) => set({ cap: e.target.value })}
                    className="h-9 w-28"
                  />
                  <p className="text-xs text-muted-foreground">0 or empty stamps every page.</p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                data-testid="pdf-watermark-run"
                onClick={() => void stampAndDownload()}
                disabled={stampBusy || !ready}
                className="min-h-11"
              >
                {stampBusy
                  ? <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  : <Download className="size-4" aria-hidden="true" />}
                {stampBusy ? 'Stamping…' : 'Stamp & download'}
              </Button>
              {(stampError || stampNote) && (
                <p
                  role="status"
                  aria-live="polite"
                  className={cn(
                    'max-w-prose rounded-lg border p-3 text-sm',
                    stampError
                      ? 'border-destructive/30 bg-destructive/5 text-destructive'
                      : 'border-primary/30 bg-primary/5 text-primary',
                  )}
                >
                  {stampError || stampNote}
                </p>
              )}
            </div>
          </>
        )}

        <PrivacyStrip detail="pdf.js renders the preview and pdf-lib writes the stamp entirely in this tab; there is no upload code on the page. The control panel remembers your choices in this browser only (sow-pdf-watermark-settings-v1); the PDF and the logo are never stored." />
      </div>
    </div>
  )
}

/** Rough Helvetica Bold advance-width estimate for the PREVIEW overlay only;
 *  the export measures with the real embedded font. 0.66 em per character is
 *  the uppercase-heavy ballpark, close enough to position a preview. */
function estimateTextWidth(text: string, sizePt: number): number {
  return text.length * sizePt * 0.66
}
