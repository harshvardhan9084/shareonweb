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
//
// Proof of work before processing: dropping a file runs a PREFLIGHT only —
// page count, file size and a page-1 thumbnail. Nothing is compressed until
// the explicit "Compress now" button is pressed; a corrupt file is named
// right there in the preflight, by the same honest error a run would give.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { fileToPdfData, getPdfjs, pdfToBlob } from '@/lib/pdf-loader'
import { cn } from '@/lib/utils'

const PAGE_CAP = 100
// The compressor holds the original and rebuilds it page by page in this
// tab — past this size both copies together crowd out the tab's memory.
const PDF_CAP_BYTES = 100 * 1024 ** 2

// File-discard notice, one flag per tool slug: a loaded file lives in
// component state and is destroyed on in-app navigation. Leaving with a file
// loaded flags it, so the next visit says what happened instead of showing a
// bare dropzone that pretends nothing happened. Nothing about the file
// itself is persisted — the flag is one string.
const DISCARD_FLAG = 'sow.fileDiscarded.compress-pdf'

// Named quality presets: one click sets render scale AND JPEG quality
// together — the two knobs that decide output size and sharpness. Neutral,
// honest names, ordered small to large.
const PRESETS: Array<{ name: string; scale: number; quality: number }> = [
  { name: 'Screen (small)', scale: 0.75, quality: 0.45 },
  { name: 'Balanced', scale: 1, quality: 0.55 },
  { name: 'Print quality', scale: 1.5, quality: 0.8 },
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

interface CompressPdfSettings {
  /** Render scale — the same knob the scale buttons set. */
  scale: number
  /** JPEG quality, 0–1. */
  quality: number
  /** Target size in KB; null = off, every run uses the knobs as-is. */
  targetKB: number | null
  /** Render every page as grayscale before encoding. */
  grayscale: boolean
}

const DEFAULTS: CompressPdfSettings = {
  scale: 1,
  quality: 0.6,
  targetKB: null,
  grayscale: false,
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
  /** Page-1 renders of the original and of the compressed file — the visible
   *  proof pair, published a moment after the result itself. */
  beforeUrl?: string
  afterUrl?: string
}

/** What the preflight knows about a dropped file, shown before any
 *  compression is allowed to run. */
interface PreflightMeta {
  pages: number
  bytes: number
  /** Page-1 thumbnail as a JPEG data URL; null when the render failed (the
   *  page count and size stay honest either way). */
  thumbUrl: string | null
}

export function PdfCompressTool() {
  const [fileName, setFileName] = useState('')
  // Settings memory (sow-compresspdf-settings-v1): the preset knobs, the
  // target size and the grayscale choice persist, so another run never
  // re-enters them.
  const [settings, set] = useToolSettings<CompressPdfSettings>('compresspdf', DEFAULTS)
  const { scale, quality, targetKB, grayscale } = settings
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  // Per-attempt status line while a target-size search is running.
  const [searchStatus, setSearchStatus] = useState<string | null>(null)
  const [result, setResult] = useState<CompressionResult | null>(null)
  const [error, setError] = useState('')
  // Non-error honest notices (e.g. "the original is already under the target").
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  // Preflight state: metadata read before any compression is allowed.
  const [meta, setMeta] = useState<PreflightMeta | null>(null)
  const [preflightBusy, setPreflightBusy] = useState(false)
  // File-discard notice (see DISCARD_FLAG) and the no-file preset hint.
  const [discardNotice, setDiscardNotice] = useState(false)
  const [presetHint, setPresetHint] = useState(false)
  const fileRef = useRef<File | null>(null)
  const runId = useRef(0)
  // Invalidates a stale preflight the same way runId invalidates a stale run.
  const preflightRun = useRef(0)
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
    grayscale: boolean,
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
      if (grayscale) {
        // Honest grayscale: a real luminance pass over the rendered page —
        // not a CSS filter that would never reach the encoded JPEG.
        const px = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const d = px.data
        for (let p = 0; p < d.length; p += 4) {
          const g = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2])
          d[p] = g
          d[p + 1] = g
          d[p + 2] = g
        }
        ctx.putImageData(px, 0, 0)
      }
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

  /** Render page 1 of the original and of the compressed file — the pair the
   *  ProofPair widget shows. Runs after a result lands; a stale run (or a
   *  replaced result) discards its work silently. Proof is best-effort: when
   *  either render fails the before/after numbers carry the run alone. */
  const publishProof = useCallback(async (file: File, blob: Blob, id: number, target: CompressionResult) => {
    try {
      const pdfjs = await getPdfjs()
      const renderPageOne = async (data: Uint8Array): Promise<string | null> => {
        const doc = await pdfjs.getDocument({ data }).promise
        try {
          const page = await doc.getPage(1)
          const base = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: Math.min(1.5, 480 / base.width) })
          const canvas = document.createElement('canvas')
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          const ctx = canvas.getContext('2d')
          if (!ctx) return null
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          await page.render({ canvasContext: ctx, viewport }).promise
          const url = canvas.toDataURL('image/jpeg', 0.82)
          page.cleanup()
          return url
        } finally {
          void doc.destroy()
        }
      }
      const beforeUrl = await renderPageOne(await fileToPdfData(file))
      const afterUrl = await renderPageOne(new Uint8Array(await blob.arrayBuffer()))
      if (runId.current !== id || resultRef.current !== target) return
      if (!beforeUrl || !afterUrl) return
      setResult((prev) => (prev === target ? { ...target, beforeUrl, afterUrl } : prev))
    } catch {
      // No proof pair this run — the numbers still tell the story.
    }
  }, [])

  /** Take ownership of a finished raster: wrap its blob in a result with a
   *  fresh object URL (the previous result's URL was already revoked by the
   *  caller) and publish it through the ref mirror and state, then start the
   *  page-1 proof renders. */
  const adopt = useCallback((file: File, r: RasterResult, id: number, note?: string) => {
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
    void publishProof(file, r.blob, id, newResult)
  }, [publishProof])

  /** Proof-of-work preflight: read the dropped PDF with pdf.js, take the real
   *  page count and render page 1 as a small thumbnail — all BEFORE any
   *  compression may run. A corrupt or encrypted file surfaces here, with
   *  the same honest error the compression run itself would produce. */
  const runPreflight = useCallback(async (file: File) => {
    const id = ++preflightRun.current
    setPreflightBusy(true)
    setMeta(null)
    try {
      const pdfjs = await getPdfjs()
      const data = await fileToPdfData(file)
      const doc = await pdfjs.getDocument({ data }).promise
      let thumbUrl: string | null = null
      try {
        const page = await doc.getPage(1)
        const base = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: Math.min(1.5, 320 / base.width) })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          await page.render({ canvasContext: ctx, viewport }).promise
          thumbUrl = canvas.toDataURL('image/jpeg', 0.8)
        }
        page.cleanup()
      } catch {
        // An exotic file can refuse the page-1 render while its metadata is
        // still readable — the thumbnail is best-effort, never a blocker.
        thumbUrl = null
      }
      const pages = doc.numPages
      doc.destroy()
      if (preflightRun.current !== id) return
      setMeta({ pages, bytes: file.size, thumbUrl })
    } catch (e) {
      if (preflightRun.current !== id) return
      setError(
        e instanceof Error ? e.message : 'This PDF could not be read. Encrypted or malformed files are named honestly.',
      )
      setMeta(null)
    } finally {
      if (preflightRun.current === id) setPreflightBusy(false)
    }
  }, [])

  /** The plain knob run: exactly the historical behavior, one render, result
   *  published as-is. */
  const runCompress = useCallback(async (file: File, scale: number, quality: number, grayscale: boolean) => {
    const id = ++runId.current
    setBusy(true)
    setError('')
    setNotice('')
    setSearchStatus(null)
    const prev = resultRef.current
    if (prev) URL.revokeObjectURL(prev.url)
    resultRef.current = null
    setResult(null)
    try {
      const r = await rasterize(file, scale, quality, id, (done, total) => setProgress({ done, total }), grayscale)
      if (runId.current !== id) return
      if (r.partial) setError(partialPagesMsg(r))
      adopt(file, r, id)
    } catch (e) {
      if (runId.current === id) {
        setError(e instanceof Error ? e.message : 'This PDF could not be read. Encrypted or malformed files are named honestly.')
      }
    } finally {
      if (runId.current === id) setBusy(false)
    }
  }, [adopt, rasterize])

  /** Target-size run: at most TARGET_SEARCH_ATTEMPTS whole renders hunting
   *  for the best file at or under the target (in KB). Probe the knobs' floor
   *  first (if even that misses, the file has bottomed out — say so and
   *  stop), then the ceiling (if that already fits, the sharpest setting is
   *  simply the answer), then binary-search the range with what is left of
   *  the budget. The winning file is published with its real size and the
   *  knobs that produced it — never a promise of the target itself. */
  const runTargetSearch = useCallback(async (file: File, kb: number) => {
    const id = ++runId.current
    setBusy(true)
    setError('')
    setNotice('')
    setSearchStatus(null)
    const prev = resultRef.current
    if (prev) URL.revokeObjectURL(prev.url)
    resultRef.current = null
    setResult(null)
    const targetBytes = kb * 1000 // SI, matching formatBytes on this page
    const label = `${kb} KB`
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
      const floor = await rasterize(file, 0.75, 0.3, id, onPage, grayscale)
      if (runId.current !== id) return
      if (floor.blob.size > targetBytes) {
        set({ scale: 0.75, quality: 0.3 })
        if (floor.partial) setError(partialPagesMsg(floor))
        adopt(
          file,
          floor,
          id,
          `Target ${label}: this file bottoms out at ${formatBytes(floor.blob.size)} with the strongest setting (0.75× scale, 30% JPEG quality) — ${label} is not reachable without wrecking the pages further.`,
        )
        return
      }
      // Attempt 2 — the ceiling: the sharpest knobs. If that fits, the best
      // possible quality is under the target and the search can stop early.
      attempts = 2
      setSearchStatus(`Target-size search — attempt ${attempts} of up to ${TARGET_SEARCH_ATTEMPTS}: the sharpest setting (2× scale, 95% quality)`)
      const top = await rasterize(file, 2, 0.95, id, onPage, grayscale)
      if (runId.current !== id) return
      if (top.blob.size <= targetBytes) {
        set({ scale: 2, quality: 0.95 })
        if (top.partial) setError(partialPagesMsg(top))
        adopt(
          file,
          top,
          id,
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
        const r = await rasterize(file, knobs.scale, knobs.quality, id, onPage, grayscale)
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
      set({ scale: best.scale, quality: best.quality })
      if (best.r.partial) setError(partialPagesMsg(best.r))
      adopt(
        file,
        best.r,
        id,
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
  }, [adopt, grayscale, rasterize, set])

  useEffect(() => {
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount-only run invalidation: the live runId must be bumped so in-flight compress() work discards its result
      runId.current++
      // eslint-disable-next-line react-hooks/exhaustive-deps -- same unmount-only invalidation for a preflight still reading
      preflightRun.current++
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url)
      // Leaving with a file loaded destroys it silently — flag it so the next
      // visit to this page says so instead of offering a bare dropzone.
      if (fileRef.current) {
        try {
          window.sessionStorage.setItem(DISCARD_FLAG, '1')
        } catch {
          // Storage refused; the honest notice is best-effort by design.
        }
      }
    }
  }, [])

  // A flag left by the previous visit means the file the user loaded then is
  // gone now — say so above the dropzone, once.
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISCARD_FLAG) === '1') setDiscardNotice(true)
    } catch {
      // Storage refused — no notice, nothing else changes.
    }
  }, [])

  const dismissDiscardNotice = () => {
    setDiscardNotice(false)
    try {
      window.sessionStorage.removeItem(DISCARD_FLAG)
    } catch {
      // Storage refused — the in-memory dismissal still applies.
    }
  }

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
    setPresetHint(false)
    setDiscardNotice(false)
    try {
      window.sessionStorage.removeItem(DISCARD_FLAG)
    } catch {
      // Storage refused — the in-memory dismissal still applies.
    }
    // A new file retires everything computed from the old one — result,
    // run and notices — so nothing from file A can ever be shown as file B's.
    runId.current++
    setBusy(false)
    const prev = resultRef.current
    if (prev) URL.revokeObjectURL(prev.url)
    resultRef.current = null
    setResult(null)
    setProgress(null)
    setSearchStatus(null)
    setError('')
    setNotice('')
    setMeta(null)
    // Proof of work, not auto-processing: preflight only. Compression waits
    // for the explicit "Compress now" press.
    void runPreflight(file)
  }

  // A target is live only when it is a real positive size; anything else —
  // empty, malformed, zero, negative — leaves the presets and knobs in charge.
  const hasTarget = targetKB !== null && Number.isFinite(targetKB) && targetKB > 0

  const delta = result ? result.afterBytes - result.beforeBytes : 0
  const pct = result && result.beforeBytes > 0 ? Math.round((delta / result.beforeBytes) * 100) : 0

  // A preset is highlighted only while BOTH knobs equal its values; moving
  // the scale buttons or the quality slider by hand clears the highlight.
  const activePreset = PRESETS.find((p) => p.scale === scale && p.quality === quality)?.name ?? null
  const applyPreset = (p: (typeof PRESETS)[number]) => {
    if (!fileRef.current) {
      // No file: a preset would silently do nothing — say what is needed.
      setPresetHint(true)
      return
    }
    // A preset only arms the knobs; the run itself waits for the explicit
    // button, same as every other setting change.
    set({ scale: p.scale, quality: p.quality })
  }

  // The one trigger a run has — presets and knobs arm, this fires. Requires
  // the preflight (the visible proof of what is about to be processed).
  const compressNow = () => {
    if (!fileRef.current || busy || !meta) return
    if (hasTarget) void runTargetSearch(fileRef.current, targetKB as number)
    else void runCompress(fileRef.current, scale, quality, grayscale)
  }

  return (
    <div className="space-y-4">
      {/* Left-and-come-back honesty: the file loaded last visit is gone. */}
      {discardNotice && (
        <div
          className="flex items-start justify-between gap-3 rounded-xl border bg-card p-3"
          role="status"
          data-testid="pdf-discard-notice"
        >
          <p className="text-sm text-muted-foreground">
            The file you loaded earlier was discarded when you left this page — drop it again to continue.
          </p>
          <button
            type="button"
            onClick={dismissDiscardNotice}
            className="shrink-0 text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      )}

      <DropZone
        onFiles={onFiles}
        accept=".pdf,application/pdf"
        multiple={false}
        title="Drop a PDF to compress"
        hint="Rasterized and rebuilt inside this tab — nothing uploads"
      />

      {/* Presets live outside the file card on purpose: they can be picked
          before a file exists, and picking one without a file says what is
          needed instead of doing nothing. */}
      <div data-testid="pdf-quality-presets" className="rounded-xl border bg-card p-4 sm:p-5">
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
        {presetHint && (
          <p className="mt-2 text-xs text-muted-foreground" role="status" data-testid="pdf-preset-hint">
            Drop a PDF first, then pick a preset.
          </p>
        )}
      </div>

      {fileName && (
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          {/* Proof of work: what the file IS, read before anything may run. */}
          <div className="flex flex-wrap items-center gap-4">
            {meta?.thumbUrl && (
              <img
                src={meta.thumbUrl}
                alt={`Page 1 of ${fileName}`}
                className="h-24 w-auto shrink-0 rounded-lg border"
              />
            )}
            <div className="min-w-0 flex-1 basis-48">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="mt-0.5 text-xs text-muted-foreground" data-testid="pdf-preflight-meta">
                {meta
                  ? `${meta.pages} page${meta.pages === 1 ? '' : 's'} · ${formatBytes(meta.bytes)} — nothing compressed yet.`
                  : 'Reading the PDF…'}
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-2"
                disabled={busy || !meta}
                onClick={compressNow}
                data-testid="pdf-compress-now"
              >
                {hasTarget ? 'Compress to target' : 'Compress now'}
              </Button>
            </div>
          </div>
          <div className="mt-4 max-w-xs">
              <Label htmlFor="cp-target-mb" className="text-xs text-muted-foreground">
                Target size (KB, optional)
              </Label>
              <Input
                id="cp-target-mb"
                data-testid="pdf-target-size"
                type="number"
                min={10}
                step={50}
                inputMode="numeric"
                placeholder="e.g. 500"
                value={targetKB ?? ''}
                disabled={busy}
                aria-describedby="cp-target-hint"
                onChange={(e) => {
                  const v = e.target.value === '' ? null : Number(e.target.value)
                  set({ targetKB: v })
                  setNotice('')
                }}
                className="mt-1.5 h-9"
              />
              <p id="cp-target-hint" className="mt-1 text-xs text-muted-foreground">
                {hasTarget
                  ? 'On — each run searches up to 8 renders for the best file at or under the target. The presets and knobs pause; press “Compress to target” to run.'
                  : targetKB !== null
                    ? 'Enter a size above zero, or empty the field to use the presets and knobs as before.'
                    : 'Optional — set a size like 500 (KB) and the run searches for the best file at or under it instead of using the knobs directly.'}
              </p>
            </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className="flex-1 min-w-48">
              <Label htmlFor="cp-scale" className="text-xs text-muted-foreground">
                Render scale — {scale}× ({scale === 0.75 ? 'smallest' : scale === 1 ? 'screen' : scale === 1.5 ? 'sharp' : 'retina'})
              </Label>
              <div className="mt-1.5 flex gap-1.5" role="group" aria-label="Render scale">
                {[0.75, 1, 1.5, 2].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => set({ scale: s })}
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
                onChange={(e) => set({ quality: Number(e.target.value) })}
                className="mt-2 w-full accent-primary"
              />
            </div>
            <button
              type="button"
              onClick={() => set({ grayscale: !grayscale })}
              aria-pressed={grayscale}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                grayscale ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:bg-muted',
              )}
            >
              Grayscale
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {hasTarget
              ? 'With a target size set, each run searches the scale and quality knobs — at most 8 whole renders — for the best file at or under the target; the presets and knobs apply again when the field is emptied. Page dimensions stay at the original print size either way.'
              : `Nothing runs until you press “Compress now”. Changing the presets or knobs just arms the settings for the next run on ${fileName} — lower scale and quality mean a smaller file; page dimensions stay at the original print size either way.`}
            {' '}Grayscale renders every page in black-and-white before encoding — usually smaller for scans.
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
          {result.beforeUrl && result.afterUrl && (
            <ProofPair
              className="mt-3"
              beforeUrl={result.beforeUrl}
              afterUrl={result.afterUrl}
              alt="Page 1 before and after compression"
              beforeLabel="Original page 1"
              afterLabel="Compressed page 1"
              beforeMeta={`whole file ${formatBytes(result.beforeBytes)}`}
              afterMeta={`whole file ${formatBytes(result.afterBytes)}`}
            />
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

      <PrivacyStrip detail="Compression happens entirely in this tab: pdf.js renders the pages to canvases, pdf-lib rebuilds the file in memory, and the download comes straight from your browser. There is no upload code on this page. Your preset, target size and grayscale choice stay in this browser (sow-compresspdf-settings-v1); the PDF never does." />
    </div>
  )
}
