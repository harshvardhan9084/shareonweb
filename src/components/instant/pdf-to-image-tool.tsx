'use client'

// PDF to Image Studio — every page rendered to a canvas by pdf.js (the same
// engine Firefox uses), exported as PNG, JPG or WebP at 1×/2×/3×, one page
// or a ZIP of the run. The PDF is parsed and rasterized inside this tab;
// there is no upload code on the page.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, DownloadAllButton, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { cn } from '@/lib/utils'

type PdfjsModule = Awaited<ReturnType<typeof getPdfjs>>

type ImageFormat = 'png' | 'jpg' | 'webp'

const MIME: Record<ImageFormat, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
}

/** A parsed pdf.js document — cached for the loaded file so scale, format and
 *  quality changes reuse it instead of re-reading and re-parsing the PDF. */
type PdfDoc = Awaited<ReturnType<PdfjsModule['getDocument']>['promise']>

interface RenderedPage {
  page: number
  blob: Blob
  url: string
  width: number
  height: number
}

const PAGE_CAP = 100

interface PageParse {
  pages: number[]
  error: string | null
}

/** Parse the Pages control: empty = every page (capped), "3" = one page,
 *  "2-4" = an inclusive range. Bounds are checked against the loaded PDF. */
function parsePageSpec(spec: string, numPages: number): PageParse {
  const raw = spec.trim()
  if (!raw) {
    return {
      pages: Array.from({ length: Math.min(numPages, PAGE_CAP) }, (_, i) => i + 1),
      error: null,
    }
  }
  const range = /^(\d+)\s*-\s*(\d+)$/.exec(raw)
  if (range) {
    const a = Number(range[1])
    const b = Number(range[2])
    if (a > b) {
      return { pages: [], error: `The range “${raw}” runs backwards; the first page number must come first.` }
    }
    if (a < 1 || b > numPages) {
      return { pages: [], error: `This document has ${numPages.toLocaleString()} page${numPages === 1 ? '' : 's'}; the range “${raw}” goes outside 1–${numPages.toLocaleString()}.` }
    }
    return { pages: Array.from({ length: b - a + 1 }, (_, i) => a + i), error: null }
  }
  if (/^\d+$/.test(raw)) {
    const n = Number(raw)
    if (n < 1 || n > numPages) {
      return { pages: [], error: `This document has ${numPages.toLocaleString()} page${numPages === 1 ? '' : 's'}; page ${raw} is outside 1–${numPages.toLocaleString()}.` }
    }
    return { pages: [n], error: null }
  }
  return { pages: [], error: 'Enter one page (“3”) or a range (“2-4”); leave the field empty for every page.' }
}

interface BaseDims {
  w: number
  h: number
}

interface PdfToImageSettings {
  /** Export format — WebP is only offered when the canvas really encodes it. */
  format: ImageFormat
  /** Render scale: 1× screen, 2× print, 3× high-res. */
  scale: number
  /** Encoder quality for JPG/WebP, 0–1. */
  quality: number
  /** Page spec: empty = all pages, "3", "2-4". */
  pagesSpec: string
}

const DEFAULTS: PdfToImageSettings = {
  format: 'png',
  scale: 2,
  quality: 0.92,
  pagesSpec: '',
}

export function PdfToImageTool() {
  const [fileName, setFileName] = useState('')
  const [pageCount, setPageCount] = useState(0)
  const [pages, setPages] = useState<RenderedPage[]>([])
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState('')
  // Settings memory (sow-pdftoimage-settings-v1): format, scale, quality and
  // the page range persist, so another export never re-enters them.
  const [settings, set] = useToolSettings<PdfToImageSettings>('pdftoimage', DEFAULTS)
  const { scale, format, quality, pagesSpec } = settings
  const [baseDims, setBaseDims] = useState<BaseDims | null>(null)
  const [busy, setBusy] = useState(false)
  // The first selected page as a viewer shows it (a 1× render) — the
  // "before" side of the proof pair against the exported image.
  const [pdfPageUrl, setPdfPageUrl] = useState<string | null>(null)
  const [webpSupported, setWebpSupported] = useState(false)
  const fileRef = useRef<File | null>(null)
  const runId = useRef(0)
  // The parsed document is cached per loaded file: changing scale, format,
  // quality or the Pages spec re-renders from the cached doc instead of
  // re-reading and re-parsing the PDF bytes on every tweak.
  const docRef = useRef<PdfDoc | null>(null)
  const docFileRef = useRef<File | null>(null)
  const qualityTimer = useRef<number | null>(null)

  const cleanup = () => {
    setPages((prev) => {
      for (const p of prev) URL.revokeObjectURL(p.url)
      return []
    })
  }

  // WebP support is probed after mount (the repo's deferred-probe pattern):
  // an unsupported browser would silently hand back PNG bytes under a .webp
  // name, so the option only appears when the canvas really encodes WebP.
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const c = document.createElement('canvas')
        c.width = 1
        c.height = 1
        setWebpSupported(c.toDataURL('image/webp').startsWith('data:image/webp'))
      } catch {
        setWebpSupported(false)
      }
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const clearQualityTimer = useCallback(() => {
    if (qualityTimer.current !== null) {
      window.clearTimeout(qualityTimer.current)
      qualityTimer.current = null
    }
  }, [])

  const destroyDoc = useCallback(() => {
    const doc = docRef.current
    docRef.current = null
    docFileRef.current = null
    if (doc) doc.destroy()
  }, [])

  /** Return the parsed document for `file`, parsing (and caching) only when
   *  the cache holds a different File. Callers must re-check their runId
   *  after every await: a newer run may have destroyed and replaced the
   *  cached document mid-flight, and a stale run must never touch it. */
  const ensureDoc = useCallback(async (file: File): Promise<PdfDoc> => {
    const cached = docRef.current
    if (cached && docFileRef.current === file) return cached
    destroyDoc()
    const pdfjs = await getPdfjs()
    const data = await fileToPdfData(file)
    const doc = await pdfjs.getDocument({ data }).promise
    // A newer run may have cached its own document while this parse was in
    // flight — the loser destroys itself; its caller's runId guard discards
    // the result without touching the winner's cached document.
    if (docRef.current) {
      doc.destroy()
      throw new Error('This document was replaced while it was loading.')
    }
    docRef.current = doc
    docFileRef.current = file
    return doc
  }, [destroyDoc])

  const renderAll = useCallback(async (file: File, scale: number, format: ImageFormat, quality: number, spec: string) => {
    const id = ++runId.current
    clearQualityTimer()
    setBusy(true)
    setError('')
    cleanup()
    try {
      const doc = await ensureDoc(file)
      if (runId.current !== id) return
      // The Pages choice is bounds-checked here, where the real page count is known.
      const parsed = parsePageSpec(spec, doc.numPages)
      if (parsed.error) {
        setError(parsed.error)
        setPageCount(doc.numPages)
        setProgress(null)
        return
      }
      if (parsed.pages.length > PAGE_CAP) {
        setError(`That range covers ${parsed.pages.length.toLocaleString()} pages; one run renders at most ${PAGE_CAP}. Split it into two passes.`)
        setPageCount(doc.numPages)
        setProgress(null)
        return
      }
      const list = parsed.pages
      setPageCount(doc.numPages)
      setProgress({ done: 0, total: list.length })
      // Base size of the first selected page drives the honest per-page estimate.
      const first = await doc.getPage(list[0])
      if (runId.current !== id) return
      const baseViewport = first.getViewport({ scale: 1 })
      setBaseDims({ w: baseViewport.width, h: baseViewport.height })
      // Proof "before" side: the same page at viewer scale (1×), rendered
      // once here and compared against the export in the ProofPair below.
      const proofVp = first.getViewport({ scale: Math.min(1, 480 / baseViewport.width) })
      const proofCanvas = document.createElement('canvas')
      proofCanvas.width = Math.ceil(proofVp.width)
      proofCanvas.height = Math.ceil(proofVp.height)
      const proofCtx = proofCanvas.getContext('2d')
      if (proofCtx) {
        proofCtx.fillStyle = '#ffffff'
        proofCtx.fillRect(0, 0, proofCanvas.width, proofCanvas.height)
        await first.render({ canvasContext: proofCtx, viewport: proofVp }).promise
        if (runId.current === id) setPdfPageUrl(proofCanvas.toDataURL('image/jpeg', 0.85))
      }
      first.cleanup()
      const out: RenderedPage[] = []
      let done = 0
      for (const i of list) {
        if (runId.current !== id) {
          // superseded by a newer run — release what this one already minted;
          // the cached doc now belongs to the newer run, so it is left alone
          for (const p of out) URL.revokeObjectURL(p.url)
          return
        }
        const page = await doc.getPage(i)
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Canvas is unavailable in this browser')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height) // JPG has no alpha
        await page.render({ canvasContext: ctx, viewport }).promise
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, MIME[format], quality),
        )
        if (!blob) throw new Error('The browser refused to encode the page')
        const entry: RenderedPage = {
          page: i,
          blob,
          url: URL.createObjectURL(blob),
          width: canvas.width,
          height: canvas.height,
        }
        out.push(entry)
        done += 1
        if (runId.current === id) {
          setPages([...out])
          setProgress({ done, total: list.length })
        }
        page.cleanup()
      }
      if (!spec.trim() && doc.numPages > PAGE_CAP) {
        setError(`Rendered the first ${PAGE_CAP} of ${doc.numPages} pages; this browser tab's memory is the honest limit. Split the file and run the rest.`)
      }
      // The doc stays cached for the next settings change; it is destroyed
      // when the file changes, is cleared, or the tab unmounts.
    } catch (e) {
      if (runId.current === id) {
        setError(e instanceof Error ? e.message : 'This PDF could not be read. Encrypted or malformed files are named honestly.')
      }
    } finally {
      if (runId.current === id) setBusy(false)
    }
  }, [clearQualityTimer, ensureDoc])

  const onFiles = (files: File[]) => {
    const file = files.find((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))
    if (!file) {
      setError('That is not a PDF. Drop a .pdf file.')
      return
    }
    fileRef.current = file
    setFileName(file.name)
    setBaseDims(null)
    setPdfPageUrl(null)
    void renderAll(file, scale, format, quality, pagesSpec)
  }

  // Re-render on setting changes when a file is loaded. The Pages field only
  // commits on Enter or blur, so typing a range does not fire a run per keystroke.
  // Overrides exist because setState in the same handler is not visible yet —
  // the select handlers pass the value they just set.
  const rerender = (overrides?: { scale?: number; format?: ImageFormat; spec?: string }) => {
    const file = fileRef.current
    if (!file) return
    const nextScale = overrides?.scale ?? scale
    const nextFormat = overrides?.format ?? format
    const nextSpec = overrides?.spec ?? pagesSpec
    const parsed = parsePageSpec(nextSpec, pageCount)
    if (parsed.error) {
      setError(parsed.error)
      return
    }
    void renderAll(file, nextScale, nextFormat, quality, nextSpec)
  }

  // The debounced quality re-render must read the settings as they are when
  // the timer fires (another control may have changed in the meantime), not
  // the closure that scheduled it — hence the ref-held latest rerender.
  const rerenderRef = useRef<() => void>(() => {})
  useEffect(() => {
    rerenderRef.current = rerender
  })

  // Keyboard parity for the JPG quality slider: onChange (arrow keys, drag)
  // schedules a debounced re-render ~250ms after the last input, while
  // onMouseUp/onTouchEnd still commit immediately (renderAll cancels any
  // pending debounce when it starts, so the two never double-render).
  const onQualityInput = (value: number) => {
    set({ quality: value })
    clearQualityTimer()
    qualityTimer.current = window.setTimeout(() => {
      qualityTimer.current = null
      rerenderRef.current()
    }, 250)
  }

  useEffect(() => {
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount-only run invalidation: the live runId must be bumped so in-flight renderAll() work discards its result
      runId.current++
      if (qualityTimer.current !== null) window.clearTimeout(qualityTimer.current)
      const doc = docRef.current
      docRef.current = null
      docFileRef.current = null
      if (doc) doc.destroy()
      setPages((prev) => {
        for (const p of prev) URL.revokeObjectURL(p.url)
        return []
      })
    }
  }, [])

  const baseName = fileName.replace(/\.pdf$/i, '')
  const pageFile = (p: RenderedPage) => `${baseName || 'pdf'}-page-${String(p.page).padStart(3, '0')}.${format}`
  const totalSize = pages.reduce((a, p) => a + p.blob.size, 0)

  const downloadOne = (p: RenderedPage) => downloadBlob(p.blob, pageFile(p))

  const downloadZip = async () => {
    const { default: JSZip } = await import('jszip')
    const zip = new JSZip()
    for (const p of pages) zip.file(pageFile(p), p.blob)
    const out = await zip.generateAsync({ type: 'blob' })
    downloadBlob(out, `${baseName || 'pdf'}-images.zip`)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {!fileName && (
          <DropZone
            onFiles={onFiles}
            accept="application/pdf,.pdf"
            multiple={false}
            title="Drop a PDF to turn its pages into images"
            hint="Parsed and rendered by pdf.js inside this tab; nothing uploads"
          />
        )}

        {fileName && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-medium">{fileName}</span>
                {pageCount > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {pageCount} page{pageCount === 1 ? '' : 's'}
                    {progress && `, rendered ${progress.done}/${progress.total}`}
                  </span>
                )}
                {pages.length > 0 && <span className="text-xs text-muted-foreground">· {formatBytes(totalSize)} total</span>}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  fileRef.current = null
                  clearQualityTimer()
                  destroyDoc()
                  setFileName('')
                  setPageCount(0)
                  setProgress(null)
                  setError('')
                  setBaseDims(null)
                  setPdfPageUrl(null)
                  cleanup()
                }}
              >
                <X className="size-4" aria-hidden="true" /> Choose another PDF
              </Button>
            </div>

            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="p2i-pages">Pages</Label>
                <Input
                  id="p2i-pages"
                  data-testid="pdftoimg-pages"
                  inputMode="numeric"
                  value={pagesSpec}
                  placeholder="All pages"
                  disabled={busy}
                  onChange={(e) => set({ pagesSpec: e.target.value.replace(/[^\d\-\s]/g, '') })}
                  onKeyDown={(e) => { if (e.key === 'Enter') rerender() }}
                  onBlur={() => rerender()}
                  aria-describedby="p2i-pages-hint"
                  className="h-9 w-32"
                />
                <p id="p2i-pages-hint" className="text-xs text-muted-foreground">
                  One page (“3”) or a range (“2-4”); empty = all{pageCount > 0 ? ` ${pageCount.toLocaleString()}` : ''} pages.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p2i-scale">Scale</Label>
                <select
                  id="p2i-scale"
                  data-testid="pdftoimg-scale"
                  value={scale}
                  onChange={(e) => { const v = Number(e.target.value); set({ scale: v }); rerender({ scale: v }) }}
                  disabled={busy}
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                >
                  <option value={1}>1× (screen)</option>
                  <option value={2}>2× (print)</option>
                  <option value={3}>3× (high-res)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p2i-format">Format</Label>
                <select
                  id="p2i-format"
                  value={format}
                  onChange={(e) => { const v = e.target.value as ImageFormat; set({ format: v }); rerender({ format: v }) }}
                  disabled={busy}
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="png">PNG (lossless)</option>
                  <option value="jpg">JPG (smaller)</option>
                  {webpSupported && <option value="webp">WebP (small, modern)</option>}
                </select>
                {/* Format education (two lines, follows the selection) — what
                    each format trades, stated before the render runs. */}
                <p data-testid="pdftoimg-format-note" className="max-w-64 text-xs leading-relaxed text-muted-foreground">
                  {format === 'png'
                    ? 'PNG keeps every pixel exactly and supports transparency; best for screenshots, graphics and re-editing.'
                    : format === 'jpg'
                      ? 'JPG trades a little fidelity for much smaller files; best for photos and sharing.'
                      : 'WebP trades a little fidelity for small files, usually smaller than JPG at the same quality.'}
                </p>
              </div>
              {(format === 'jpg' || format === 'webp') && (
                <div className="space-y-1.5">
                  <Label htmlFor="p2i-quality">Image quality</Label>
                  <input
                    id="p2i-quality"
                    type="range"
                    min={0.4}
                    max={1}
                    step={0.02}
                    value={quality}
                    onChange={(e) => onQualityInput(Number(e.target.value))}
                    onMouseUp={() => rerender()}
                    onTouchEnd={() => rerender()}
                    className="w-40"
                  />
                  <span className="ml-1 font-mono text-xs text-muted-foreground">{Math.round(quality * 100)}%</span>
                </div>
              )}
            </div>

            {baseDims && (
              <p data-testid="pdftoimg-dims" className="text-xs text-muted-foreground">
                Estimated output ≈ {Math.round(baseDims.w * scale).toLocaleString()} × {Math.round(baseDims.h * scale).toLocaleString()} px per page at {scale}×
                (an estimate from the first selected page; page sizes can differ inside a PDF, and each image card
                below shows its real size).
              </p>
            )}

            {progress && progress.done < progress.total && (
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full w-full origin-left rounded-full bg-primary transition-transform motion-reduce:transition-none"
                  style={{ transform: `scaleX(${Math.min(1, Math.max(0.02, progress.done / Math.max(progress.total, 1)))})` }}
                />
              </div>
            )}

            {error && (
              <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            {pages.length > 0 && (
              <>
                {pdfPageUrl && (
                  <ProofPair
                    className="mt-4"
                    beforeUrl={pdfPageUrl}
                    afterUrl={pages[0].url}
                    alt={`Page ${pages[0].page}: the PDF page as a viewer shows it, against the exported ${format.toUpperCase()} image`}
                    beforeLabel="PDF page (viewer render)"
                    afterLabel={`${format.toUpperCase()} export`}
                    beforeMeta="rendered at 1× from the PDF"
                    afterMeta={`${pages[0].width}×${pages[0].height} px · ${formatBytes(pages[0].blob.size)}`}
                  />
                )}
                <div role="status" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {pages.map((p) => (
                    <figure key={p.page} className="group relative overflow-hidden rounded-lg border bg-muted/30">
                      {/* object-contain keeps landscape/tall pages shape-faithful in the grid */}
                      <img src={p.url} alt={`Page ${p.page} rendered at ${p.width}×${p.height}`} className="aspect-[3/4] w-full object-contain" loading="lazy" />
                      <figcaption className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs">
                        <span className="font-medium">Page {p.page}</span>
                        <span className="text-muted-foreground">{p.width}×{p.height}</span>
                      </figcaption>
                      <button
                        type="button"
                        onClick={() => downloadOne(p)}
                        className="absolute inset-x-2 bottom-9 flex items-center justify-center gap-1.5 rounded-md bg-background/90 px-2 py-1.5 text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                        aria-label={`Download page ${p.page} as ${format.toUpperCase()}`}
                      >
                        <Download className="size-3.5" aria-hidden="true" /> Download
                      </button>
                    </figure>
                  ))}
                </div>
                <div className={cn('mt-4 flex flex-wrap items-center gap-2.5', busy && 'pointer-events-none opacity-60')}>
                  <Button type="button" onClick={downloadZip} disabled={pages.length < 2}>
                    <Download className="size-4" aria-hidden="true" />
                    {busy ? 'Rendering…' : `Download all ${pages.length} as ZIP`}
                  </Button>
                  <span className="text-xs text-muted-foreground">Hover a page for its single download.</span>
                </div>
              </>
            )}
          </>
        )}

        <PrivacyStrip detail="The PDF is read into this tab's memory, each page is rasterized by pdf.js onto a local canvas, and the images are written straight to your downloads. There is no upload step anywhere on this page. Your format, scale, quality and page-range choices stay in this browser (sow-pdftoimage-settings-v1); the PDF never does." />
      </div>
    </div>
  )
}
