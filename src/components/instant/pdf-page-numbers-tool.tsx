'use client'

// PDF Page Numbers — stamp numbering onto every page of a PDF. The preview is
// the user's own first page rendered by pdf.js onto a canvas, with the exact
// stamp text overlaid at the exact spot pdf-lib will write: every offset is
// scaled by previewWidth / pageWidthInPoints, so each choice is checkable
// before export. Export embeds standard-font Helvetica with pdf-lib and draws
// the label on every stamped page (left/center/right via widthOfTextAtSize,
// y = margin for bottom, pageHeight − margin − size for top). Both engines run
// inside this tab; there is no upload code on the page.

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

/** The four label formats the registry promises. */
type NumberFormat = 'plain' | 'dash' | 'pageOf' | 'slash'

interface PdfPageNumbersSettings {
  /** Vertical stamp anchor. */
  vPos: 'top' | 'bottom'
  /** Horizontal stamp anchor. */
  hPos: 'left' | 'center' | 'right'
  /** Margin from the page edge, in points (kept as typed; parsed on use). */
  margin: string
  /** Stamp text size, in points (kept as typed; parsed on use). */
  size: string
  /** Which label format the pages carry. */
  format: NumberFormat
  /** Number shown on the first stamped page (kept as typed; parsed on use). */
  start: string
  /** Leave page 1 — the cover — unstamped. */
  skipFirst: boolean
  /** Stamp only the first N pages; empty or 0 = every page. */
  cap: string
}

const DEFAULTS: PdfPageNumbersSettings = {
  vPos: 'bottom',
  hPos: 'center',
  margin: '36',
  size: '12',
  format: 'plain',
  start: '1',
  skipFirst: false,
  cap: '',
}

// The preview canvas fits ~640px wide; tall pages cap at 800px so a poster
// page can't demand a canvas taller than the screen. Same 100 MB family cap
// the other PDF tools state, for the same reason.
const PREVIEW_WIDTH = 640
const PREVIEW_MAX_HEIGHT = 800
const PDF_CAP_BYTES = 100 * 1024 ** 2

/** Parse a typed numeric control: empty or junk falls back to the default,
 *  then the value is clamped so a fat-fingered 400pt margin can't push the
 *  stamp off the page. */
function parseBounded(raw: string, fallback: number, min: number, max: number): number {
  const n = Number(raw.trim())
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

/** The dash format uses the EN dash (–, U+2013) even though the registry copy
 *  shows the math minus (−, U+2212): standard-font Helvetica encodes WinAnsi
 *  only, and pdf-lib throws `WinAnsi cannot encode "−" (0x2212)` on export.
 *  The en dash encodes cleanly and reads the same; the overlay shows exactly
 *  what the PDF will carry. */
function formatLabel(n: number, total: number, format: NumberFormat): string {
  switch (format) {
    case 'plain':
      return `${n}`
    case 'dash':
      return `– ${n} –`
    case 'pageOf':
      return `Page ${n} of ${total}`
    case 'slash':
      return `${n}/${total}`
  }
}

interface StampPlan {
  /** The pages that carry a stamp, in order, with the label each gets. */
  labels: Array<{ pageIndex: number; label: string }>
  /** Pages counted by "of N" — the skipped cover still counts. */
  total: number
}

/** Work out which pages get a stamp and what each says. `cap` is a page-range
 *  cap over physical pages (0/empty = all); a skipped cover gets NO label but
 *  DOES count toward the "of N" total, so the numbering math stays checkable:
 *  with Skip first page on, page 2 of a 10-page file reads "Page 1 of 10". */
function buildStampPlan(pageCount: number, start: number, skipFirst: boolean, cap: number | null, format: NumberFormat): StampPlan {
  const total = cap === null ? pageCount : Math.min(cap, pageCount)
  const labels: StampPlan['labels'] = []
  let n = start
  for (let p = 1; p <= total; p++) {
    if (skipFirst && p === 1) continue
    labels.push({ pageIndex: p, label: formatLabel(n, total, format) })
    n++
  }
  return { labels, total }
}

/** Name the failure honestly: encrypted files get the plain sentence, other
 *  errors keep the engine's own message. */
function describeExportError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  if (/encrypt/i.test(msg)) {
    return 'This PDF is encrypted — stamping needs an unlocked file. Remove the password with your desktop PDF app first, then try again.'
  }
  return `Could not stamp this PDF: ${msg}`
}

interface PreviewDims {
  /** Canvas size in CSS pixels (= backing pixels; drawn 1:1). */
  w: number
  h: number
  /** Page 1's width in PDF points — the denominator of the overlay scale. */
  pageW: number
}

export function PdfPageNumbersTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [dims, setDims] = useState<PreviewDims | null>(null)
  const [stampBusy, setStampBusy] = useState(false)
  const [stampError, setStampError] = useState('')
  const [stampNote, setStampNote] = useState('')
  // Settings memory (sow-pdf-page-numbers-settings-v1): the whole control
  // panel persists, so another stamp run never re-enters it. The FILE never
  // persists — it lives in this state alone.
  const [settings, set] = useToolSettings<PdfPageNumbersSettings>('pdf-page-numbers', DEFAULTS)
  const { vPos, hPos, margin, size, format, start, skipFirst, cap: capRaw } = settings
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const previewRun = useRef(0)

  // The controls are kept as typed strings (so a half-typed number never
  // fights the user); the stamp math reads the parsed, clamped values.
  const marginPt = parseBounded(margin, 36, 0, 400)
  const sizePt = parseBounded(size, 12, 1, 144)
  const startNum = Math.max(1, Math.floor(parseBounded(start, 1, 1, 1_000_000)))
  const capTrim = capRaw.trim()
  const cap = capTrim === '' || capTrim === '0' || !Number.isFinite(Number(capTrim))
    ? null
    : Math.max(0, Math.floor(Number(capTrim)))

  const plan = useMemo<StampPlan | null>(() => {
    if (pageCount === 0) return null
    return buildStampPlan(pageCount, startNum, skipFirst, cap, format)
  }, [pageCount, startNum, skipFirst, cap, format])

  // Render page 1 of the loaded file onto the canvas with pdf.js, once per
  // file — the stamp overlay is pure CSS positioning and updates live with
  // every control without re-rendering the page.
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
        setDims({ w: canvas.width, h: canvas.height, pageW: base.width })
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
      setPreviewError(`That PDF is ${formatBytes(pdf.size)} — this page caps at 100 MB per PDF, because pdf.js parses the whole document into this tab. Split the file with a desktop tool first.`)
      return
    }
    setStampError('')
    setStampNote('')
    setFile(pdf)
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

  // The page-1 overlay: the stamp text pdf-lib will write on page 1 (nothing
  // overlays the preview when the cover is skipped). k is preview pixels per
  // PDF point; every point-based offset multiplies by it.
  const k = dims ? dims.w / dims.pageW : 0
  const firstStamp = plan?.labels.find((l) => l.pageIndex === 1) ?? null
  const overlayStyle: CSSProperties | null = firstStamp && dims
    ? {
        position: 'absolute',
        fontFamily: 'Helvetica, "Helvetica Neue", Arial, sans-serif',
        fontSize: `${sizePt * k}px`,
        // pdf-lib's y is a text baseline; a line box sits a hair above it —
        // within a couple of points at stamp sizes, close enough to mirror.
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color: '#000000',
        ...(hPos === 'left'
          ? { left: marginPt * k }
          : hPos === 'center'
            ? { left: '50%', transform: 'translateX(-50%)' }
            : { right: marginPt * k }),
        ...(vPos === 'bottom' ? { bottom: marginPt * k } : { top: marginPt * k }),
      }
    : null

  const stampAndDownload = async () => {
    const f = file
    if (!f || !plan || plan.labels.length === 0 || stampBusy) return
    setStampBusy(true)
    setStampError('')
    setStampNote('')
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
      // updateMetadata:false — a page-number stamp must not silently rewrite
      // the document-info dictionary (pdf-lib's default load stamps
      // Producer/ModDate with its own values).
      const doc = await PDFDocument.load(await fileToPdfData(f), { updateMetadata: false })
      const font = await doc.embedFont(StandardFonts.Helvetica)
      for (const { pageIndex, label } of plan.labels) {
        // Page sizes can differ inside one PDF — alignment is computed per page.
        const page = doc.getPage(pageIndex - 1)
        const w = page.getWidth()
        const h = page.getHeight()
        const textW = font.widthOfTextAtSize(label, sizePt)
        const x = hPos === 'left'
          ? marginPt
          : hPos === 'center'
            ? (w - textW) / 2
            : w - marginPt - textW
        const y = vPos === 'bottom' ? marginPt : h - marginPt - sizePt
        page.drawText(label, { x, y, size: sizePt, font, color: rgb(0, 0, 0) })
      }
      const out = await doc.save()
      const base = f.name.replace(/\.pdf$/i, '') || 'pdf'
      setStampNote(`Stamped ${plan.labels.length} page${plan.labels.length === 1 ? '' : 's'} onto a fresh copy — downloading ${base}-numbered.pdf.`)
      downloadBlob(pdfToBlob(out), `${base}-numbered.pdf`)
    } catch (e) {
      setStampError(describeExportError(e))
    } finally {
      setStampBusy(false)
    }
  }

  // The checkable numbering-math footnote.
  const planEmpty = plan !== null && plan.labels.length === 0
  const firstLabel = plan && plan.labels.length > 0 ? plan.labels[0].label : null
  const lastLabel = plan && plan.labels.length > 0 ? plan.labels[plan.labels.length - 1].label : null
  const firstPage = plan && plan.labels.length > 0 ? plan.labels[0].pageIndex : null
  const lastPage = plan && plan.labels.length > 0 ? plan.labels[plan.labels.length - 1].pageIndex : null

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {!file && (
          <div data-testid="pdf-page-numbers-dropzone">
            <DropZone
              onFiles={onFiles}
              accept="application/pdf,.pdf"
              multiple={false}
              title="Drop a PDF to stamp page numbers onto it"
              hint="The preview renders your own first page here; pdf-lib writes the numbers — nothing uploads"
              promise="I'll render page 1 into a preview the moment it lands and overlay the stamp exactly where pdf-lib will write it."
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

            {/* Live preview — the user's own page 1 with the exact stamp spot
                overlaid, scaled by previewWidth / pageWidthInPoints. */}
            <div className="mt-3 rounded-xl border bg-muted/30 p-3">
              <div className="overflow-x-auto">
                <div
                  data-testid="pdf-page-numbers-preview"
                  className="relative mx-auto"
                  style={dims ? { width: dims.w } : undefined}
                >
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={firstStamp && dims ? `Preview of page 1 with the stamp “${firstStamp.label}” overlaid` : 'Preview of page 1 of this PDF'}
                    className="block rounded-md border"
                  />
                  {overlayStyle && firstStamp && (
                    <span style={overlayStyle} aria-hidden="true">{firstStamp.label}</span>
                  )}
                </div>
              </div>
              <p role="status" aria-live="polite" className="mt-2 text-xs text-muted-foreground">
                {previewError
                  ? previewError
                  : previewBusy
                    ? 'Rendering the preview from your PDF…'
                    : ''}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {planEmpty || firstLabel === null || lastLabel === null || firstPage === null || lastPage === null ? (
                  'No page gets a stamp with these choices.'
                ) : (
                  <>
                    Numbering math: {plan?.labels.length} stamp{plan?.labels.length === 1 ? '' : 's'} — “{firstLabel}” lands on page {firstPage}, the last (“{lastLabel}”) on page {lastPage}, over {plan?.total} counted page{plan?.total === 1 ? '' : 's'}.{' '}
                    {skipFirst && 'The skipped cover gets NO stamp but still counts toward “of N” totals — with Skip first page on, page 2 of a 10-page file reads “Page 1 of 10”. '}
                    {cap !== null && `The cap keeps everything after page ${cap} unstamped.`}
                  </>
                )}
              </p>
            </div>

            {/* Controls — persisted (sow-pdf-page-numbers-settings-v1); the
                overlay above follows every change live. */}
            <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-4 rounded-xl border p-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Vertical position</p>
                <RadioGroup
                  value={vPos}
                  onValueChange={(v) => set({ vPos: v as 'top' | 'bottom' })}
                  className="flex gap-4"
                  aria-label="Vertical stamp position"
                >
                  <Label htmlFor="pnum-pos-top" className="flex items-center gap-2 text-sm font-normal">
                    <RadioGroupItem value="top" id="pnum-pos-top" /> Top
                  </Label>
                  <Label htmlFor="pnum-pos-bottom" className="flex items-center gap-2 text-sm font-normal">
                    <RadioGroupItem value="bottom" id="pnum-pos-bottom" /> Bottom
                  </Label>
                </RadioGroup>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Horizontal position</p>
                <RadioGroup
                  value={hPos}
                  onValueChange={(v) => set({ hPos: v as 'left' | 'center' | 'right' })}
                  className="flex gap-4"
                  aria-label="Horizontal stamp position"
                >
                  <Label htmlFor="pnum-pos-left" className="flex items-center gap-2 text-sm font-normal">
                    <RadioGroupItem value="left" id="pnum-pos-left" /> Left
                  </Label>
                  <Label htmlFor="pnum-pos-center" className="flex items-center gap-2 text-sm font-normal">
                    <RadioGroupItem value="center" id="pnum-pos-center" /> Center
                  </Label>
                  <Label htmlFor="pnum-pos-right" className="flex items-center gap-2 text-sm font-normal">
                    <RadioGroupItem value="right" id="pnum-pos-right" /> Right
                  </Label>
                </RadioGroup>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pnum-margin">Margin (pt)</Label>
                <Input
                  id="pnum-margin"
                  type="number"
                  min={0}
                  max={400}
                  value={margin}
                  onChange={(e) => set({ margin: e.target.value })}
                  className="h-9 w-24"
                />
                <p className="text-xs text-muted-foreground">Distance from the page edge.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pnum-size">Text size (pt)</Label>
                <Input
                  id="pnum-size"
                  type="number"
                  min={1}
                  max={144}
                  value={size}
                  onChange={(e) => set({ size: e.target.value })}
                  className="h-9 w-24"
                />
                <p className="text-xs text-muted-foreground">Height of the stamp glyphs.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pnum-format">Format</Label>
                <select
                  id="pnum-format"
                  data-testid="pdf-page-numbers-format"
                  value={format}
                  onChange={(e) => set({ format: e.target.value as NumberFormat })}
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="plain">1</option>
                  <option value="dash">– 1 –</option>
                  <option value="pageOf">Page 1 of N</option>
                  <option value="slash">1/N</option>
                </select>
                <p className="text-xs text-muted-foreground">N is the counted-page total.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pnum-start">Start number</Label>
                <Input
                  id="pnum-start"
                  type="number"
                  min={1}
                  value={start}
                  onChange={(e) => set({ start: e.target.value })}
                  className="h-9 w-24"
                />
                <p className="text-xs text-muted-foreground">The first stamped page gets this number.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pnum-cap">First N pages only</Label>
                <Input
                  id="pnum-cap"
                  type="number"
                  min={0}
                  value={capRaw}
                  placeholder="All pages"
                  onChange={(e) => set({ cap: e.target.value })}
                  className="h-9 w-28"
                />
                <p className="text-xs text-muted-foreground">0 or empty stamps every page.</p>
              </div>
              <div className="flex items-center gap-2 self-center">
                <Switch id="pnum-skip-first" checked={skipFirst} onCheckedChange={(v) => set({ skipFirst: v })} />
                <Label htmlFor="pnum-skip-first">Skip first page</Label>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                data-testid="pdf-page-numbers-stamp"
                onClick={() => void stampAndDownload()}
                disabled={stampBusy || plan === null || plan.labels.length === 0}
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

        <PrivacyStrip detail="pdf.js renders the preview and pdf-lib writes the numbers entirely in this tab — there is no upload code on the page. The control panel remembers your choices in this browser only (sow-pdf-page-numbers-settings-v1); the PDF itself is never stored." />
      </div>
    </div>
  )
}
