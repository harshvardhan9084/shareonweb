'use client'

// PDF Compressor — the rasterization route, stated plainly: each page is
// rendered by pdf.js at a chosen scale, encoded as JPEG at a chosen quality,
// and the JPEGs are rebuilt into a fresh PDF with pdf-lib at the original
// page size. That genuinely shrinks scan-heavy and image-heavy PDFs, and it
// equally honestly costs text selectability — the page says so before you
// run it. Vector-heavy files can come out LARGER; the result panel names the
// outcome either way. Everything runs in this tab.
//
// Optional target-size mode: with a size set, a run instead searches the same
// scale/quality knobs — at most 8 whole renders — for the best file at or
// under the target, reports the achieved size honestly, and when even the
// strongest setting cannot reach the target it says the file has bottomed
// out instead of quietly delivering a bigger number.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { fileToPdfData, getPdfjs, pdfToBlob } from '@/lib/pdf-loader'
import { cn } from '@/lib/utils'

const PAGE_CAP = 100
// The compressor holds the original and rebuilds it page by page in this
// tab — past this size both copies together crowd out the tab's memory.
const PDF_CAP_BYTES = 100 * 1024 ** 2

// Named quality presets: one click sets render scale AND JPEG quality
// together — the two knobs that decide output size and sharpness.
const PRESETS: Array<{ name: string; scale: number; quality: number }> = [
  { name: 'Screen', scale: 1, quality: 0.55 },
  { name: 'Ebook', scale: 0.75, quality: 0.45 },
  { name: 'Printer', scale: 1.5, quality: 0.8 },
]

// Target-size mode: one render per attempt, hard-capped. Two probes (the
// knobs' floor and ceiling) plus six binary-search steps — after that the
// search stops and reports the best file it actually produced.
const TARGET_SEARCH_ATTEMPTS = 8

/** The knobs' floor and ceiling, by the bounds the UI itself offers: the
 *  smallest scale button (0.75×) and the quality slider's minimum (0.3) are
 *  the floor; the largest scale button (2×) and the slider's maximum (0.95)
 *  are the ceiling. A strength t ∈ [0,1] walks floor → ceiling with both
 *  knobs non-decreasing, so output size grows with t and the range can be
 *  binary-searched. */
function targetKnobs(t: number): { scale: number; quality: number } {
  return {
    scale: t < 0.25 ? 0.75 : t < 0.5 ? 1 : t < 0.75 ? 1.5 : 2,
    quality: Math.min(0.95, Math.max(0.3, 0.3 + t * 0.65)),
  }
}

interface RasterResult {
  blob: Blob
  pages: number
  widthPt: number
  heightPt: number
  /** True when the document had more pages than PAGE_CAP and only the first
   *  PAGE_CAP were rasterized. */
  partial: boolean
  pageCount: number
}

const partialPagesMsg = (r: RasterResult) =>
  `Only the first ${PAGE_CAP} of ${r.pageCount} pages were compressed — tab memory is the honest limit. Split the file for the rest.`

interface CompressionResult {
  url: string
  blob: Blob
  beforeBytes: number
  afterBytes: number
  pages: number
  widthPt: number
  heightPt: number
  /** Target-size mode: the honest outcome line (achieved size and knobs, or
   *  the bottoms-out verdict) shown above the usual before/after numbers. */
  note?: string
}

export function PdfCompressTool() {
  const [fileName, setFileName] = useState('')
  const [originalBytes, setOriginalBytes] = useState(0)
  const [scale, setScale] = useState(1)
  const [quality, setQuality] = useState(0.6)
  // Target size in MB — empty means off, and every run uses the knobs as-is.
  const [targetMB, setTargetMB] = useState<number | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  // Per-attempt status line while a target-size search is running.
  const [searchStatus, setSearchStatus] = useState<string | null>(null)
  const [result, setResult] = useState<CompressionResult | null>(null)
  const [error, setError] = useState('')
  // Non-error honest notices (e.g. "the original is already under the target").
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<File | null>(null)
  const runId = useRef(0)
  // Mirror of result so the unmount cleanup can revoke the object URL
  // without depending on state.
  const resultRef = useRef<CompressionResult | null>(null)

  /** One full rasterize-and-rebuild pass at the given knobs. Throws on real
   *  errors; when a newer run has superseded this one it destroys the parsed
   *  document and throws a sentinel the callers' runId guards discard. Does
   *  not touch state — the callers own busy/progress/result. */
  const rasterize = useCallback(async (
    file: File,
    scale: number,
    quality: number,
    id: number,
    onPage: (done: number, total: number) => void,
  ): Promise<RasterResult> => {
    const pdfjs = await getPdfjs()
    const data = await fileToPdfData(file)
    const doc = await pdfjs.getDocument({ data }).promise
    const total = Math.min(doc.numPages, PAGE_CAP)
    const numPages = doc.numPages

    // pdf-lib is imported lazily too: it only reaches the browser when a
    // compression actually runs.
    const { PDFDocument } = await import('pdf-lib')
    const out = await PDFDocument.create()

    onPage(0, total)
    for (let i = 1; i <= total; i++) {
      if (runId.current !== id) {
        doc.destroy() // superseded — release the document this run still holds
        throw new Error('superseded')
      }
      const page = await doc.getPage(i)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        doc.destroy()
        throw new Error('Canvas is unavailable in this browser')
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, viewport }).promise
      const jpgBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality),
      )
      if (!jpgBlob) {
        doc.destroy()
        throw new Error('The browser refused to encode the page')
      }
      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer())
      const img = await out.embedJpg(jpgBytes)
      // The new page keeps the ORIGINAL point size (scale-1 viewport), so
      // print dimensions never change — only the pixel density does.
      const newPage = out.addPage([base.width, base.height])
      newPage.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height })
      onPage(i, total)
      page.cleanup()
    }
    const bytes = await out.save()
    doc.destroy()
    const blob = pdfToBlob(bytes)
    const page0 = await out.getPage(0)
    return {
      blob,
      pages: total,
      widthPt: Math.round(page0.getWidth()),
      heightPt: Math.round(page0.getHeight()),
      partial: numPages > PAGE_CAP,
      pageCount: numPages,
    }
  }, [])

  /** Take ownership of a finished raster: wrap its blob in a result with a
   *  fresh object URL (the previous result's URL was already revoked by the
   *  caller) and publish it through the ref mirror and state. */
  const adopt = useCallback((file: File, r: RasterResult, note?: string) => {
    const newResult: CompressionResult = {
      url: URL.createObjectURL(r.blob),
      blob: r.blob,
      beforeBytes: file.size,
      afterBytes: r.blob.size,
      pages: r.pages,
      widthPt: r.widthPt,
      heightPt: r.heightPt,
    }
    if (note) newResult.note = note
    resultRef.current = newResult
    setResult(newResult)
  }, [])

  /** The plain knob run: exactly the historical behavior, one render, result
   *  published as-is. */
  const runCompress = useCallback(async (file: File, scale: number, quality: number) => {
    const id = ++runId.current
    setBusy(true)
    setError('')
    setNotice('')
    setSearchStatus(null)
    const prev = resultRef.current
    if (prev) URL.revokeObjectURL(prev.url)
    resultRef.current = null
    setResult(null)
    setOriginalBytes(file.size)
    try {
      const r = await rasterize(file, scale, quality, id, (done, total) => setProgress({ done, total }))
      if (runId.current !== id) return
      if (r.partial) setError(partialPagesMsg(r))
      adopt(file, r)
    } catch (e) {
      if (runId.current === id) {
        setError(e instanceof Error ? e.message : 'This PDF could not be read. Encrypted or malformed files are named honestly.')
      }
    } finally {
      if (runId.current === id) setBusy(false)
    }
  }, [adopt, rasterize])

  /** Target-size run: at most TARGET_SEARCH_ATTEMPTS whole renders hunting
   *  for the best file at or under the target. Probe the knobs' floor first
   *  (if even that misses, the file has bottomed out — say so and stop), then
   *  the ceiling (if that already fits, the sharpest setting is simply the
   *  answer), then binary-search the range with what is left of the budget.
   *  The winning file is published with its real size and the knobs that
   *  produced it — never a promise of the target itself. */
  const runTargetSearch = useCallback(async (file: File, mb: number) => {
    const id = ++runId.current
    setBusy(true)
    setError('')
    setNotice('')
    setSearchStatus(null)
    const prev = resultRef.current
    if (prev) URL.revokeObjectURL(prev.url)
    resultRef.current = null
    setResult(null)
    setOriginalBytes(file.size)
    const targetBytes = mb * 1024 ** 2
    const label = `${mb} MB`
    const onPage = (done: number, total: number) => setProgress({ done, total })
    try {
      // A target the original already meets needs no run and no result —
      // compressing further would only add weight.
      if (file.size <= targetBytes) {
        setNotice(`The original is already ${formatBytes(file.size)} — under the ${label} target, so there is nothing to compress.`)
        return
      }
      // Attempt 1 — the floor of the knob bounds: smallest scale button,
      // lowest quality slider value.
      let attempts = 1
      setSearchStatus(`Target-size search — attempt ${attempts} of up to ${TARGET_SEARCH_ATTEMPTS}: the strongest setting (0.75× scale, 30% quality)`)
      const floor = await rasterize(file, 0.75, 0.3, id, onPage)
      if (runId.current !== id) return
      if (floor.blob.size > targetBytes) {
        setScale(0.75)
        setQuality(0.3)
        if (floor.partial) setError(partialPagesMsg(floor))
        adopt(
          file,
          floor,
          `Target ${label}: this file bottoms out at ${formatBytes(floor.blob.size)} with the strongest setting (0.75× scale, 30% JPEG quality) — ${label} is not reachable without wrecking the pages further.`,
        )
        return
      }
      // Attempt 2 — the ceiling: the sharpest knobs. If that fits, the best
      // possible quality is under the target and the search can stop early.
      attempts = 2
      setSearchStatus(`Target-size search — attempt ${attempts} of up to ${TARGET_SEARCH_ATTEMPTS}: the sharpest setting (2× scale, 95% quality)`)
      const top = await rasterize(file, 2, 0.95, id, onPage)
      if (runId.current !== id) return
      if (top.blob.size <= targetBytes) {
        setScale(2)
        setQuality(0.95)
        if (top.partial) setError(partialPagesMsg(top))
        adopt(
          file,
          top,
          `Target ${label}: achieved ${formatBytes(top.blob.size)} at the sharpest setting (2× scale, 95% JPEG quality) — the highest quality already fits, so the search stopped after ${attempts} renders.`,
        )
        return
      }
      // Attempts 3…8 — binary search the knob range. t=0 is known under the
      // target (the floor probe), t=1 known over it (the ceiling probe), so
      // every under-target hit updates the best candidate.
      let lo = 0
      let hi = 1
      let best: { r: RasterResult; scale: number; quality: number } = { r: floor, scale: 0.75, quality: 0.3 }
      while (attempts < TARGET_SEARCH_ATTEMPTS) {
        const t = (lo + hi) / 2
        const knobs = targetKnobs(t)
        attempts += 1
        setSearchStatus(`Target-size search — attempt ${attempts} of up to ${TARGET_SEARCH_ATTEMPTS}: scale ${knobs.scale}×, quality ${Math.round(knobs.quality * 100)}%`)
        const r = await rasterize(file, knobs.scale, knobs.quality, id, onPage)
        if (runId.current !== id) return
        if (r.blob.size <= targetBytes) {
          lo = t
          best = { r, scale: knobs.scale, quality: knobs.quality }
        } else {
          hi = t
        }
      }
      // The knobs land on the values that produced the delivered file, so
      // the UI and the download never disagree.
      setScale(best.scale)
      setQuality(best.quality)
      if (best.r.partial) setError(partialPagesMsg(best.r))
      adopt(
        file,
        best.r,
        `Target ${label}: achieved ${formatBytes(best.r.blob.size)} at ${best.scale}× scale and ${Math.round(best.quality * 100)}% JPEG quality — the best under-target match in ${attempts} renders.`,
      )
    } catch (e) {
      if (runId.current === id) {
        setError(e instanceof Error ? e.message : 'This PDF could not be read. Encrypted or malformed files are named honestly.')
      }
    } finally {
      if (runId.current === id) {
        setBusy(false)
        setSearchStatus(null)
      }
    }
  }, [adopt, rasterize])

  useEffect(() => {
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount-only run invalidation: the live runId must be bumped so in-flight compress() work discards its result
      runId.current++
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url)
    }
  }, [])

  const onFiles = (files: File[]) => {
    const file = files.find((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))
    if (!file) {
      setError('That is not a PDF. Drop a .pdf file.')
      return
    }
    if (file.size > PDF_CAP_BYTES) {
      setError(
        `That PDF is ${formatBytes(file.size)} — this page caps at 100 MB per PDF, because the original and the rebuilt copy are both held in this tab's memory. Use a desktop tool for anything bigger.`,
      )
      return
    }
    fileRef.current = file
    setFileName(file.name)
    if (targetMB !== null && Number.isFinite(targetMB) && targetMB > 0) {
      void runTargetSearch(file, targetMB)
    } else {
      void runCompress(file, scale, quality)
    }
  }

  // A target is live only when it is a real positive size; anything else —
  // empty, malformed, zero, negative — leaves the presets and knobs in charge.
  const hasTarget = targetMB !== null && Number.isFinite(targetMB) && targetMB > 0

  const delta = result ? result.afterBytes - result.beforeBytes : 0
  const pct = result && result.beforeBytes > 0 ? Math.round((delta / result.beforeBytes) * 100) : 0

  // A preset is highlighted only while BOTH knobs equal its values; moving
  // the scale buttons or the quality slider by hand clears the highlight.
  const activePreset = PRESETS.find((p) => p.scale === scale && p.quality === quality)?.name ?? null
  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setScale(p.scale)
    setQuality(p.quality)
    if (!fileRef.current || busy) return
    // With a target set, presets only load their knob values for when the
    // target is emptied — the bounded search runs from the button, not from
    // a preset that would otherwise be ignored mid-run.
    if (hasTarget) return
    // explicit values, like the slider handlers — state may not be applied yet
    void runCompress(fileRef.current, p.scale, p.quality)
  }

  return (
    <div className="space-y-4">
      <DropZone
        onFiles={onFiles}
        accept=".pdf,application/pdf"
        multiple={false}
        title="Drop a PDF to compress"
        hint="Rasterized and rebuilt inside this tab — nothing uploads"
      />

      {fileName && (
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div data-testid="pdf-quality-presets" className="mb-3">
            <p className="text-xs font-medium text-muted-foreground">Quality presets</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Quality presets">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => applyPreset(p)}
                  aria-pressed={activePreset === p.name}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    activePreset === p.name
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-background hover:bg-muted',
                  )}
                >
                  {p.name}
                  <span className={cn('ml-1 font-normal', activePreset === p.name ? 'opacity-75' : 'text-muted-foreground')}>
                    {p.scale}× · {Math.round(p.quality * 100)}%
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">Presets set render scale + image quality together.</p>
            <div className="mt-3 max-w-xs">
              <Label htmlFor="cp-target-mb" className="text-xs text-muted-foreground">
                Target size (MB, optional)
              </Label>
              <Input
                id="cp-target-mb"
                data-testid="pdf-target-size"
                type="number"
                min={0.1}
                step={0.1}
                inputMode="decimal"
                placeholder="e.g. 1"
                value={targetMB ?? ''}
                disabled={busy}
                aria-describedby="cp-target-hint"
                onChange={(e) => {
                  const v = e.target.value === '' ? null : Number(e.target.value)
                  setTargetMB(v)
                  setNotice('')
                }}
                className="mt-1.5 h-9"
              />
              <p id="cp-target-hint" className="mt-1 text-xs text-muted-foreground">
                {hasTarget
                  ? 'On — each run searches up to 8 renders for the best file at or under the target. The presets and knobs pause; press “Compress to target” to run.'
                  : targetMB !== null
                    ? 'Enter a size above zero, or empty the field to use the presets and knobs as before.'
                    : 'Optional — set a size like 1 and the run searches for the best file at or under it instead of using the knobs directly.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className="flex-1 min-w-48">
              <Label htmlFor="cp-scale" className="text-xs text-muted-foreground">
                Render scale — {scale}× ({scale === 0.75 ? 'smallest' : scale === 1 ? 'screen' : scale === 1.5 ? 'sharp' : 'retina'})
              </Label>
              <div className="mt-1.5 flex gap-1.5" role="group" aria-label="Render scale">
                {[0.75, 1, 1.5, 2].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setScale(s); if (fileRef.current && !busy && !hasTarget) void runCompress(fileRef.current, s, quality) }}
                    aria-pressed={scale === s}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                      scale === s ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                    )}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 min-w-48">
              <Label htmlFor="cp-quality" className="text-xs text-muted-foreground">
                JPEG quality — {Math.round(quality * 100)}%
              </Label>
              <input
                id="cp-quality"
                type="range"
                min={0.3}
                max={0.95}
                step={0.05}
                value={quality}
                onChange={(e) => {
                  const q = Number(e.target.value)
                  setQuality(q)
                  if (fileRef.current && !busy && !hasTarget) void runCompress(fileRef.current, scale, q)
                }}
                className="mt-2 w-full accent-primary"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => {
                if (!fileRef.current || busy) return
                if (targetMB !== null && Number.isFinite(targetMB) && targetMB > 0) void runTargetSearch(fileRef.current, targetMB)
                else void runCompress(fileRef.current, scale, quality)
              }}
            >
              {hasTarget ? 'Compress to target' : 'Re-compress'}
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {hasTarget
              ? 'With a target size set, each run searches the scale and quality knobs — at most 8 whole renders — for the best file at or under the target; the presets and knobs apply again when the field is emptied. Page dimensions stay at the original print size either way.'
              : `Changing the settings re-runs the compression on ${fileName}. Lower scale and quality mean a smaller file; page dimensions stay at the original print size either way.`}
          </p>
        </div>
      )}

      {busy && (progress || searchStatus) && (
        <div className="rounded-xl border bg-card p-4" role="status" aria-live="polite">
          {searchStatus && <p className="text-sm font-medium">{searchStatus}</p>}
          {progress && (
            <>
              <p className={cn('text-sm', searchStatus ? 'text-muted-foreground' : 'font-medium')}>
                Compressing… rendered {progress.done}/{progress.total}
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-primary transition-all" style={{ width: `${(progress.done / Math.max(progress.total, 1)) * 100}%` }} />
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {notice && !busy && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" role="status">
          {notice}
        </p>
      )}

      {result && (
        <div className="rounded-xl border bg-card p-4 sm:p-5" aria-live="polite">
          <h2 className="text-sm font-semibold">Result</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border bg-background px-3 py-2">
              <p className="text-xs text-muted-foreground">Before</p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{formatBytes(result.beforeBytes)}</p>
            </div>
            <div className="rounded-lg border bg-background px-3 py-2">
              <p className="text-xs text-muted-foreground">After</p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{formatBytes(result.afterBytes)}</p>
            </div>
            <div className="rounded-lg border bg-background px-3 py-2">
              <p className="text-xs text-muted-foreground">Change</p>
              <p className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${delta < 0 ? 'text-primary' : 'text-destructive'}`}>
                {delta < 0 ? '−' : '+'}{formatBytes(Math.abs(delta))} ({delta < 0 ? '' : '+'}{pct}%)
              </p>
            </div>
            <div className="rounded-lg border bg-background px-3 py-2">
              <p className="text-xs text-muted-foreground">Pages</p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{result.pages}</p>
            </div>
          </div>
          {result.note && (
            <p data-testid="pdf-target-note" className="mt-3 text-sm font-medium">{result.note}</p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            {delta < 0
              ? `Smaller by ${Math.abs(pct)}% — the JPEG re-encode won. Page size stays ${result.widthPt}×${result.heightPt} pt (the original print dimensions).`
              : `This file came out ${pct}% LARGER: it is vector-heavy (text, line art), and rasterization can only lose that compression. Use the original; no pretending.`}
            {' '}The pages are now images — text is no longer selectable or searchable.
          </p>
          <Button
            type="button"
            className="mt-3"
            onClick={() => {
              const base = fileName.replace(/\.pdf$/i, '')
              downloadBlob(result.blob, `${base}.compressed.pdf`)
            }}
          >
            <Download className="size-4" aria-hidden="true" /> Download compressed PDF
          </Button>
        </div>
      )}

      <PrivacyStrip detail="Compression happens entirely in this tab: pdf.js renders the pages to canvases, pdf-lib rebuilds the file in memory, and the download comes straight from your browser. There is no upload code on this page." />
    </div>
  )
}
