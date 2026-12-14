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
import { ChevronDown, Download, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { TwoStepClear } from '@/components/instant/two-step-clear'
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

// ── "Try a sample PDF" ─────────────────────────────────────────────────────
// The sample is GENERATED in this tab from hardcoded PDF syntax — nothing is
// fetched and no asset ships in the bundle. The visible pages carry a short
// honest report; the bulk of the bytes are invisible white filler lines, and
// that is deliberate, disclosed here: a text-only PDF rasterized to JPEG
// usually GROWS, so an unweighted sample would teach the wrong lesson. The
// filler (which renders white-on-white and never shows) gives the compressor
// real weight to shrink, so a first run ends in an honest "smaller by X%"
// verdict. Everything below is plain ASCII, so string length == byte length
// and the xref offsets can be computed directly.
const SAMPLE_PDF_PAGES: string[][] = [
  [
    'ShareOnWeb sample document',
    'Generated in this tab from hardcoded PDF syntax - nothing was fetched.',
    '',
    'This file exists so you can rehearse a compression run without spending',
    'one of your own documents. Every line you are reading is real page',
    'content: when the compressor runs, this page is rendered by pdf.js at the',
    'chosen scale, encoded as a JPEG, and rebuilt into a fresh PDF at the same',
    'print size. Nothing leaves this tab at any step.',
    '',
    'Text pages like this one are the honest hard case for rasterization.',
    'Pixels of text usually weigh more than the vector operators that drew',
    'them, so a text-only run can come out LARGER instead of smaller. When',
    'that happens here on your own files, the result panel says so in plain',
    'words instead of dressing the number up.',
    '',
    'The bulk of this file\'s bytes are invisible filler lines, which is what',
    'gives the compressor something real to shrink in this rehearsal. Try the',
    'Balanced preset first, then compare it with Screen (small) and look at',
    'the page-1 proof pair under the result numbers - the sharpest setting',
    'keeps the most legibility, the smallest one trades it for bytes.',
    '',
    'Two knobs decide the outcome together: render scale (how many pixels',
    'each page becomes) and JPEG quality (how faithfully those pixels are',
    'kept). Presets set both at once; the sliders and the target-size field',
    'fine-tune them. A target size turns a run into a short search that',
    'reports the best file at or under your number, and it says honestly',
    'when the target is not reachable.',
  ],
  [
    'What to expect from a run',
    '',
    'Scan-heavy and photo-heavy PDFs shrink the most: flat areas of a rendered',
    'page compress cheaply, so the JPEG re-encode wins big. Vector-heavy',
    'documents - text, line art, tables - are the opposite, and this page',
    'will tell you when a run came out larger rather than hiding it.',
    '',
    'The trade worth knowing before you run: the rebuilt pages are images,',
    'so text is no longer selectable or searchable in the compressed file.',
    'The preflight above the run button shows what is about to be processed',
    '- page count, file size, and a real render of page 1 - and nothing is',
    'compressed until you press the button yourself.',
    '',
    'Settings persist in this browser, so the next run never needs the panel',
    're-entered. Files do not: they live in this tab\'s memory only, and',
    'leaving the page discards them.',
    '',
    'That is the whole contract: everything runs here, the numbers are the',
    'real ones, and the verdict you read is the one the file earned.',
  ],
]

function pdfEscapeLine(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function buildSamplePdfFile(): File {
  const pageStream = (lines: string[]) => {
    let s = 'BT\n/F1 11 Tf\n16 TL\n72 720 Td\n'
    for (const line of lines) s += `(${pdfEscapeLine(line)}) Tj T*\n`
    s += 'ET\n'
    // The invisible weight: white 8pt lines stepping off the page bottom.
    // They are real content operators (the file is honest to parse) and
    // render white-on-white, so the page stays clean while the byte count
    // gives the compressor something meaningful to shrink.
    s += '1 1 1 rg\nBT\n/F1 8 Tf\n8 TL\n8 8 Td\n'
    for (let i = 0; i < 3200; i++) s += `(sow sample filler line ${String(i).padStart(4, '0')}) Tj T*\n`
    s += 'ET\n0 0 0 rg\n'
    return s
  }
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ...SAMPLE_PDF_PAGES.map((lines) => {
      const body = pageStream(lines)
      return `<< /Length ${body.length} >>\nstream\n${body}endstream`
    }),
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((body, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
  })
  const xrefStart = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const off of offsets) pdf += `${String(off).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  return new File([pdf], 'sample-report.pdf', { type: 'application/pdf' })
}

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
  // Advanced-options disclosure (one per tool, default-collapsed): its open
  // state is component state — toggling never touches the settings inside,
  // which live in useToolSettings and persist regardless.
  const [advOpen, setAdvOpen] = useState(false)
  const fileRef = useRef<File | null>(null)
  const runId = useRef(0)
  // Invalidates a stale preflight the same way runId invalidates a stale run.
  const preflightRun = useRef(0)
  // Mirror of result so the unmount cleanup can revoke the object URL
  // without depending on state.
  const resultRef = useRef<CompressionResult | null>(null)
  // Result card anchor (result-below-the-fold audit): a fresh result scrolls
  // itself into view — smooth by default, 'auto' when the OS asks for
  // reduced motion. The last-scrolled URL keeps the effect from re-firing
  // when the proof pair attaches to the same result a moment later.
  const resultCardRef = useRef<HTMLDivElement | null>(null)
  const scrolledResultUrl = useRef<string | null>(null)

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

  // Result below the fold: when a FRESH result lands, bring its card into
  // view — smooth unless the OS asks for reduced motion, then 'auto'.
  useEffect(() => {
    if (!result || !resultCardRef.current) return
    if (scrolledResultUrl.current === result.url) return
    scrolledResultUrl.current = result.url
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    resultCardRef.current.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' })
  }, [result])

  const dismissDiscardNotice = () => {
    setDiscardNotice(false)
    try {
      window.sessionStorage.removeItem(DISCARD_FLAG)
    } catch {
      // Storage refused — the in-memory dismissal still applies.
    }
  }

  /** Start over after a compression: the loaded file, its result and the
   *  preflight are cleared; the settings persist — the same no-re-entry
   *  doctrine /image's reset applies, so the next run never needs the knobs
   *  re-entered. The two-step guard mirrors /image too: erasing the loaded
   *  file is the destructive act, so it asks once. */
  const startOver = () => {
    // Invalidate any in-flight run or preflight the same way unmount does.
    runId.current++
    preflightRun.current++
    const prev = resultRef.current
    if (prev) URL.revokeObjectURL(prev.url)
    resultRef.current = null
    fileRef.current = null
    setBusy(false)
    setFileName('')
    setResult(null)
    setMeta(null)
    setProgress(null)
    setSearchStatus(null)
    setError('')
    setNotice('')
    setPresetHint(false)
  }

  /** "Try a sample PDF": builds the tiny generated report (see the block
   *  comment above buildSamplePdfFile) and hands it through the SAME onFiles
   *  path a real drop takes — every guard and the preflight apply unchanged. */
  const makeSamplePdf = () => {
    try {
      onFiles([buildSamplePdfFile()])
    } catch {
      setError('Could not generate the sample PDF in this browser.')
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

  // The result panel's ONE focal number (visual-hierarchy audit): the percent
  // saved is the headline; when the percent rounds away but the bytes moved,
  // the byte delta becomes the headline; zero change shows a plain "0%".
  const focalText =
    delta !== 0 && pct !== 0
      ? `${delta < 0 ? '−' : '+'}${Math.abs(pct)}%`
      : delta !== 0
        ? `${delta < 0 ? '−' : '+'}${formatBytes(Math.abs(delta))}`
        : '0%'
  const focalWord = delta < 0 ? 'smaller' : delta > 0 ? 'larger' : 'same size'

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
        hint="PDF files — rasterized and rebuilt inside this tab, nothing uploads."
        promise="I'll read the page count and render page 1 as a preview first — nothing compresses until you press the button."
        chooseLabel="Choose files"
      />

      {/* The rehearsal affordance, centered beneath the dropzone like /image's
          "Try a sample photo" — secondary to the dropzone's own choose
          button, with the honest disclosure of where the file comes from. */}
      <div className="flex flex-col items-center gap-2 text-center">
        <Button
          type="button"
          variant="ghost"
          className="h-10 rounded-full px-4 text-muted-foreground"
          onClick={makeSamplePdf}
          data-testid="pdf-sample"
        >
          Try a sample PDF
        </Button>
        <p className="text-xs text-muted-foreground">
          New to it? The sample PDF is generated in this tab — nothing is fetched.
        </p>
      </div>

      {/* Presets live outside the file card on purpose: they can be picked
          before a file exists, and picking one without a file says what is
          needed instead of doing nothing. */}
      <div data-testid="pdf-quality-presets" className="rounded-xl border bg-card p-4 sm:p-5">
        <p className="text-[13px] font-medium text-foreground/70">Quality presets</p>
        <div className="mt-2 flex flex-wrap gap-3" role="group" aria-label="Quality presets">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => applyPreset(p)}
              aria-pressed={activePreset === p.name}
              className={cn(
                'flex min-h-11 items-center rounded-full border px-3.5 text-xs font-medium transition-colors',
                activePreset === p.name
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-background hover:bg-muted',
              )}
            >
              {p.name}
              <span className={cn('ml-1 font-normal tabular-nums', activePreset === p.name ? 'opacity-75' : 'text-muted-foreground')}>
                {p.scale}× · {Math.round(p.quality * 100)}%
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-foreground/70">Presets set render scale + image quality together.</p>
        {presetHint && (
          <p className="mt-2 text-[13px] text-foreground/70" role="status" data-testid="pdf-preset-hint">
            Drop a PDF first, then pick a preset.
          </p>
        )}
      </div>

      {fileName && (
        <div className="rounded-xl border bg-card p-4">
          {/* Proof of work: what the file IS, read before anything may run.
              Stacked on mobile (thumb centered, text full-width) so the meta
              never squeezes into an orphan beside the larger thumbnail. */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            {meta?.thumbUrl ? (
              <img
                src={meta.thumbUrl}
                alt={`Page 1 of ${fileName}`}
                className="h-44 w-auto shrink-0 self-center rounded-lg border sm:self-auto"
              />
            ) : preflightBusy ? (
              // The preview thumbnail's slot is reserved while pdf.js reads
              // the file (skeleton audit): the real render lands in the same
              // h-44 box, so the card never jumps when the preview arrives.
              <Skeleton
                className="h-44 w-36 shrink-0 self-center rounded-lg sm:self-auto"
                aria-hidden="true"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{fileName}</p>
              {/* Two-line meta grid: the filename owns the first row; pages,
                  size and status share the second as units that wrap whole —
                  no orphaned fragment at 390px. */}
              <p
                className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs tabular-nums text-muted-foreground"
                data-testid="pdf-preflight-meta"
              >
                {meta ? (
                  <>
                    <span>{meta.pages} page{meta.pages === 1 ? '' : 's'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(meta.bytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>nothing compressed yet.</span>
                  </>
                ) : (
                  'Reading the PDF…'
                )}
              </p>
              <Button
                type="button"
                className="mt-3 h-11 px-5"
                disabled={busy || !meta}
                onClick={compressNow}
                data-testid="pdf-compress-now"
              >
                {hasTarget ? 'Compress to target' : 'Compress now'}
              </Button>
            </div>
          </div>
          {/* Advanced options (progressive-disclosure audit): ONE disclosure
              per tool, plainly labeled, default-collapsed. The essentials —
              preset choice and the run button — stay visible; the long-tail
              knobs (target-size mode, render scale, JPEG quality, grayscale)
              live here. Toggling never resets the settings inside: they are
              persisted by useToolSettings and survive open/close/mount. */}
          <Collapsible open={advOpen} onOpenChange={setAdvOpen} className="mt-4" data-testid="pdf-advanced">
            <CollapsibleTrigger
              className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-1 text-left text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Advanced options
              <ChevronDown
                className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180"
                aria-hidden="true"
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-4 pb-1 pt-2">
                <div className="max-w-xs">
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
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                  <div className="flex-1 min-w-48">
                    <Label htmlFor="cp-scale" className="text-xs text-muted-foreground">
                      Render scale — {scale}× ({scale === 0.75 ? 'smallest' : scale === 1 ? 'screen' : scale === 1.5 ? 'sharp' : 'retina'})
                    </Label>
                    <div className="mt-2 flex gap-3" role="group" aria-label="Render scale">
                      {[0.75, 1, 1.5, 2].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => set({ scale: s })}
                          aria-pressed={scale === s}
                          className={cn(
                            'flex min-h-11 items-center rounded-full border px-3.5 text-xs font-medium tabular-nums transition-colors',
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
                      'flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition-colors',
                      grayscale ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:bg-muted',
                    )}
                  >
                    Grayscale
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {hasTarget
                    ? 'With a target size set, each run searches the scale and quality knobs — at most 8 whole renders — for the best file at or under the target; the presets and knobs apply again when the field is emptied. Page dimensions stay at the original print size either way.'
                    : `Nothing runs until you press “Compress now”. Changing the presets or knobs just arms the settings for the next run on ${fileName} — lower scale and quality mean a smaller file; page dimensions stay at the original print size either way.`}
                  {' '}Grayscale renders every page in black-and-white before encoding — usually smaller for scans.
                </p>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}

      {busy && (progress || searchStatus) && (
        <div className="rounded-xl border bg-card p-4" role="status" aria-live="polite">
          {searchStatus && <p className="text-sm font-medium">{searchStatus}</p>}
          {progress && (
            <>
              <p className={cn('text-sm tabular-nums', searchStatus ? 'text-muted-foreground' : 'font-medium')}>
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
        <div ref={resultCardRef} className="rounded-xl border bg-card p-4 sm:p-5" aria-live="polite">
          <h2 className="text-sm font-semibold">Result</h2>
          {/* ONE focal number (visual-hierarchy audit): the percent saved — or
              the byte delta when the percent rounds away — biggest, boldest,
              tabular. Everything else (input size, output size, byte math,
              pages, print size) is demoted to the quiet tabular line beneath.
              Green says the shrink was real; AMBER says the file grew — the
              run succeeded, so error-red would lie about what happened. */}
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p
              className={cn(
                'text-5xl font-semibold leading-none tracking-tight tabular-nums',
                delta < 0 ? 'text-primary' : delta > 0 ? 'text-warning-foreground' : 'text-foreground',
              )}
              data-testid="pdf-focal-delta"
            >
              {focalText}
            </p>
            <p className="text-sm font-medium text-muted-foreground">{focalWord}</p>
          </div>
          {/* The honesty line, demoted but kept: the byte math the focal
              number summarizes, plus the pages and print size. */}
          <p className="mt-2 text-xs tabular-nums text-muted-foreground">
            {formatBytes(result.beforeBytes)} → {formatBytes(result.afterBytes)} ·{' '}
            {result.pages} page{result.pages === 1 ? '' : 's'} · {result.widthPt}×{result.heightPt} pt print size
          </p>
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
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              className="h-11 px-5"
              onClick={() => {
                const base = fileName.replace(/\.pdf$/i, '')
                downloadBlob(result.blob, `${base}.compressed.pdf`)
              }}
            >
              <Download className="size-4" aria-hidden="true" /> Download compressed PDF
            </Button>
            {/* Start over: the destructive act is dropping the loaded file, so
                it asks once (TwoStepClear), exactly like /image's Start over. */}
            <TwoStepClear
              question="Clear the loaded PDF and its result?"
              onErase={startOver}
              testId="pdf-start-over"
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Start over
                </>
              }
            />
          </div>
        </div>
      )}

      <PrivacyStrip detail="Compression happens entirely in this tab: pdf.js renders the pages to canvases, pdf-lib rebuilds the file in memory, and the download comes straight from your browser. There is no upload code on this page. Your preset, target size and grayscale choice stay in this browser (sow-compresspdf-settings-v1); the PDF never does." />
    </div>
  )
}
