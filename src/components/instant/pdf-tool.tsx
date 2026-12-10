'use client'

// PDF Toolkit — merge, organize (reorder / rotate / delete) and split PDFs
// entirely on this device. pdf-lib does the page surgery, pdf.js draws the
// page thumbnails so you can see what you are rearranging. No uploads.

import { useCallback, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, ChevronsUpDown, FileDown, Files,
  Loader2, RefreshCw, RotateCw, Scissors, Trash2, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DownloadAllButton, DropZone, downloadBlob, formatBytes, PrivacyStrip,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { navigateView } from '@/lib/store'
import { fileToPdfData, getPdfjs, pdfToBlob } from '@/lib/pdf-loader'

interface MergeItem {
  name: string
  size: number
  pages: number
  encrypted: boolean
  bytes: Uint8Array
}

interface PageEdit {
  /** Original 1-based page index (stable key). */
  source: number
  /** The page's own /Rotate value from the source document. */
  originalRotate: number
  /** Extra rotation applied by the user, degrees clockwise. */
  rotate: number
  deleted: boolean
}

interface SplitResult {
  name: string
  blob: Blob
}

const MAX_THUMBS = 60
const isPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)

// Per-PDF ceiling: the tools here hold every page's bytes (and, when
// merging, every document's bytes) in this tab at once. Matches the
// metadata scrubber's 100 MB precedent.
const PDF_CAP_BYTES = 100 * 1024 ** 2

/** Parse "1, 3, 5-8, 9-" (1-based, inclusive, open end allowed) into indices.
 *  A bare number selects that one page; "-3" runs from the start; "5-" to the end. */
export function parseRanges(input: string, pageCount: number): number[] {
  const out = new Set<number>()
  for (const raw of input.split(/[,\s;]+/)) {
    const part = raw.trim()
    if (!part) continue
    let from: number
    let to: number
    const range = /^(\d+)\s*-\s*(\d+)?$/.exec(part) // "5-8" or open-ended "5-"
    if (range) {
      from = parseInt(range[1], 10)
      to = range[2] !== undefined ? parseInt(range[2], 10) : pageCount
    } else if (/^\d+$/.test(part)) {
      // bare page number — exactly that one page
      from = to = parseInt(part, 10)
    } else if (/^-(\d+)$/.test(part)) {
      // open start — from the first page through this one
      from = 1
      to = parseInt(part.slice(1), 10)
    } else {
      throw new Error(`"${part}" is not a page or range like 3-7.`)
    }
    if (from < 1 || to < 1) throw new Error(`"${part}": page numbers start at 1.`)
    if (from > to) throw new Error(`"${part}": the range ends before it starts.`)
    if (from > pageCount) throw new Error(`"${part}": this document has ${pageCount} pages.`)
    for (let p = Math.min(from, pageCount); p <= Math.min(to, pageCount); p++) out.add(p)
  }
  if (out.size === 0) throw new Error('Enter at least one page or range, e.g. 1-3, 5.')
  return [...out].sort((a, b) => a - b)
}

// ---------------------------------------------------------------------------
// Q1 studio plumbing: the settings shape, the held-result shape, the quiet
// next-steps handoffs, and the shared first-page render used as proof.

/** Organize choices worth remembering: the order of kept pages, extra
 *  rotation and deletion marks, per page source. They re-apply only when the
 *  same document (same name and page count) is loaded again — never to a
 *  different file. */
interface StoredOrganize {
  docName: string
  docPages: number
  order: number[]
  rotate: Record<string, number>
  deleted: number[]
}

interface PdfSettings {
  /** File name for the merged output. */
  mergeName: string
  /** Which split control is active: page ranges, or every N pages. */
  splitMode: 'ranges' | 'every'
  /** Pages per file for the every-N split. */
  splitEvery: string
  /** The loaded document's organize edits, or null. */
  organize: StoredOrganize | null
}

const DEFAULTS: PdfSettings = {
  mergeName: 'merged.pdf',
  splitMode: 'ranges',
  splitEvery: '1',
  organize: null,
}

/** A finished merge/rebuild held in memory: seen (first-page render) before
 *  the download click, and downloadable again without re-running. */
interface PdfResult {
  blob: Blob
  name: string
  pages: number
  previewUrl: string | null
  /** Organize signature at build time — a mismatch marks the card stale. */
  sig?: string
}

/** Render page 1 of a built PDF to a small data URL — the before-download
 *  proof. Best-effort: a null means "preview unavailable", never an error. */
async function renderFirstPageUrl(bytes: Uint8Array): Promise<string | null> {
  try {
    const pdfjs = await getPdfjs()
    const pdf = await pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise
    const page = await pdf.getPage(1)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: Math.min(1.5, 480 / base.width) })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      pdf.destroy()
      return null
    }
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport }).promise
    const url = canvas.toDataURL('image/jpeg', 0.82)
    page.cleanup()
    pdf.destroy()
    return url
  } catch {
    return null
  }
}

/** Quiet handoff row under a finished result — the studio's dominated
 *  toolset one click away. Real anchors: a plain click stays in the SPA,
 *  modifier clicks reach the browser untouched. */
const NEXT_STEPS: Array<{ href: string; label: string }> = [
  { href: '/compress-pdf', label: 'Compress this PDF' },
  { href: '/pdf-text', label: 'Extract text' },
  { href: '/pdf-to-image', label: 'Convert to images' },
]

function NextSteps() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
      <span className="font-medium text-foreground">Next steps:</span>
      {NEXT_STEPS.map((s) => (
        <a
          key={s.href}
          {...spaAnchorProps(s.href, () => navigateView(s.href))}
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          {s.label}
        </a>
      ))}
    </div>
  )
}

export function PdfTool() {
  // Settings memory (sow-pdf-settings-v1): the merged file name, the split
  // mode and value, and this document's organize choices persist, so another
  // output never needs re-entry. The documents themselves stay in-session.
  const [settings, set] = useToolSettings<PdfSettings>('pdf', DEFAULTS)
  const { mergeName, splitMode, splitEvery } = settings

  const [mode, setMode] = useState<'idle' | 'merge' | 'workspace'>('idle')
  const [tab, setTab] = useState<'organize' | 'split'>('organize')

  // merge state
  const [items, setItems] = useState<MergeItem[]>([])
  const [merging, setMerging] = useState(false)
  const [mergeResult, setMergeResult] = useState<PdfResult | null>(null)

  // single-document workspace state
  const [doc, setDoc] = useState<File | null>(null)
  const [docBytes, setDocBytes] = useState<Uint8Array | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [pages, setPages] = useState<PageEdit[]>([])
  const [thumbs, setThumbs] = useState<Record<number, string>>({})
  const [thumbTotal, setThumbTotal] = useState(0)
  const [rendering, setRendering] = useState(false)
  const [building, setBuilding] = useState(false)
  const [organizeResult, setOrganizeResult] = useState<PdfResult | null>(null)
  // Snapshot of the current organize edits — persisted on every change and
  // used to mark a finished rebuild stale once the grid changes again.
  const organizeRef = useRef<StoredOrganize | null>(null)

  // split state
  const [ranges, setRanges] = useState('')
  const [splitResults, setSplitResults] = useState<SplitResult[] | null>(null)
  const [splitPreview, setSplitPreview] = useState<string | null>(null)
  const [splitsBusy, setSplitsBusy] = useState(false)

  const [busyText, setBusyText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const renderSeq = useRef(0)

  // Live range feedback: how many pages the typed range actually selects,
  // with the honest invalid-range message inline instead of only on submit.
  const rangeInfo = useMemo<{ count: number | null; error: string | null }>(() => {
    if (!ranges.trim()) return { count: null, error: null }
    try {
      return { count: parseRanges(ranges, pageCount).length, error: null }
    } catch (e) {
      return { count: null, error: e instanceof Error ? e.message : 'That range does not parse.' }
    }
  }, [ranges, pageCount])

  // Signature of the organize edits — a finished rebuild whose signature no
  // longer matches the grid is marked stale in its result card.
  const pagesSig = useMemo(
    () => pages.map((p) => `${p.source}:${p.rotate}:${p.deleted ? 'd' : ''}`).join(','),
    [pages],
  )

  const reset = useCallback(() => {
    renderSeq.current += 1
    setMode('idle')
    setItems([])
    setDoc(null)
    setDocBytes(null)
    setPages([])
    setThumbs({})
    setThumbTotal(0)
    setRanges('')
    setSplitResults(null)
    setSplitPreview(null)
    setMergeResult(null)
    setOrganizeResult(null)
    organizeRef.current = null
    setBusyText(null)
    setError(null)
  }, [])

  async function inspect(file: File): Promise<MergeItem> {
    const bytes = await fileToPdfData(file)
    try {
      // pdf-lib rides in its own chunk, loaded on first document touch.
      const { PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true })
      return {
        name: file.name, size: file.size, pages: src.getPageCount(),
        encrypted: src.isEncrypted, bytes: new Uint8Array(bytes),
      }
    } catch {
      throw new Error(`"${file.name}" is not a readable PDF (it may be corrupted).`)
    }
  }

  async function handleFiles(files: File[]) {
    setError(null)
    setSplitResults(null)
    setSplitPreview(null)
    const pdfs = files.filter(isPdf)
    if (pdfs.length === 0) {
      setError('Drop PDF files — this tool works on .pdf documents only.')
      return
    }
    const rejected = files.length - pdfs.length
    if (rejected > 0) {
      setError(`${rejected} non-PDF file${rejected === 1 ? ' was' : 's were'} skipped — only .pdf is supported here.`)
    }
    const over = pdfs.filter((f) => f.size > PDF_CAP_BYTES)
    const usable = pdfs.filter((f) => f.size <= PDF_CAP_BYTES)
    if (over.length > 0) {
      const names = over.map((f) => `"${f.name}" (${formatBytes(f.size)})`).join(', ')
      setError(
        `${names} ${over.length === 1 ? 'is' : 'are'} over the 100 MB per-PDF cap — these tools hold every page's bytes in this tab at once. Split the file with a desktop tool first.`,
      )
    }
    if (usable.length === 0) return
    setBusyText(`Reading ${usable.length} document${usable.length === 1 ? '' : 's'}…`)
    try {
      const inspected = await Promise.all(usable.map(inspect))
      if (mode === 'merge' || items.length > 0) {
        // Already merging: every drop appends, one file or many — the list
        // (and any finished merge) stays put.
        setMergeResult(null)
        setItems((prev) => [...prev, ...inspected])
        setMode('merge')
        setBusyText(null)
      } else if (inspected.length === 1) {
        await openWorkspace(inspected[0])
      } else {
        setItems(inspected)
        setMode('merge')
        setBusyText(null)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read those files.')
      setBusyText(null)
    }
  }

  /** Load the single-PDF workspace: pdf-lib for surgery, pdf.js for thumbs. */
  async function openWorkspace(item: MergeItem) {
    const doc0 = new File([new Uint8Array(item.bytes)], item.name, { type: 'application/pdf' })
    if (item.encrypted) {
      setError(`"${item.name}" is password-protected. Unlock it first, then organize or split it here.`)
      setBusyText(null)
      return
    }
    setDoc(doc0)
    setDocBytes(item.bytes)
    setPageCount(item.pages)
    setOrganizeResult(null)
    setSplitResults(null)
    setSplitPreview(null)
    // Restore this document's stored organize choices — only when the stored
    // edits name the same document (name and page count) and reference valid
    // pages. A different file always opens with fresh pages.
    const stored = settings.organize
    if (
      stored &&
      stored.docName === item.name &&
      stored.docPages === item.pages &&
      stored.order.length > 0 &&
      stored.order.every((s) => Number.isInteger(s) && s >= 1 && s <= item.pages) &&
      new Set(stored.order).size === stored.order.length
    ) {
      const known = new Set(stored.order)
      const restored: PageEdit[] = stored.order.map((source) => ({
        source,
        originalRotate: 0,
        rotate: stored.rotate[String(source)] ?? 0,
        deleted: stored.deleted.includes(source),
      }))
      for (let s = 1; s <= item.pages; s++) {
        if (!known.has(s)) restored.push({ source: s, originalRotate: 0, rotate: 0, deleted: false })
      }
      setPages(restored)
      organizeRef.current = {
        docName: item.name,
        docPages: item.pages,
        order: stored.order,
        rotate: { ...stored.rotate },
        deleted: [...stored.deleted],
      }
    } else {
      setPages(Array.from({ length: item.pages }, (_, i) => ({
        source: i + 1, originalRotate: 0, rotate: 0, deleted: false,
      })))
      organizeRef.current = null
    }
    setMode('workspace')
    setBusyText(null)
    void renderThumbs(item.bytes, item.pages, item.name)
  }

  async function renderThumbs(bytes: Uint8Array, total: number, name: string) {
    const seq = ++renderSeq.current
    setRendering(true)
    setThumbTotal(Math.min(total, MAX_THUMBS))
    try {
      const pdfjs = await getPdfjs()
      const pdf = await pdfjs.getDocument({
        data: bytes.slice(),
        isEvalSupported: false,
      }).promise
      const limit = Math.min(total, MAX_THUMBS)
      const next: Record<number, string> = {}
      for (let n = 1; n <= limit; n++) {
        if (renderSeq.current !== seq) { pdf.destroy(); return }
        const page = await pdf.getPage(n)
        // Keep the page's own rotation so previews match the real page.
        const viewport = page.getViewport({ scale: 110 / page.getViewport({ scale: 1 }).width })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport }).promise
        next[n] = canvas.toDataURL('image/jpeg', 0.75)
        page.cleanup()
        if (renderSeq.current !== seq) { pdf.destroy(); return }
        setThumbs({ ...next })
        setBusyText(n === limit && total > limit ? `Rendered ${limit} of ${total} pages — “Load all pages” for the rest.` : null)
      }
      pdf.destroy()
    } catch {
      setError(`Could not render "${name}" — the file may be corrupted. Split and merge still work on readable PDFs.`)
    } finally {
      if (renderSeq.current === seq) setRendering(false)
    }
  }

  async function renderAllThumbs() {
    if (!docBytes || !doc) return
    const seq = ++renderSeq.current
    setRendering(true)
    setThumbTotal(pageCount)
    try {
      const pdfjs = await getPdfjs()
      const pdf = await pdfjs.getDocument({ data: docBytes.slice(), isEvalSupported: false }).promise
      for (let n = 1; n <= pageCount; n++) {
        if (renderSeq.current !== seq) { pdf.destroy(); return }
        if (thumbs[n]) continue
        const page = await pdf.getPage(n)
        const viewport = page.getViewport({ scale: 110 / page.getViewport({ scale: 1 }).width })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport }).promise
        const url = canvas.toDataURL('image/jpeg', 0.75)
        page.cleanup()
        if (renderSeq.current !== seq) { pdf.destroy(); return }
        setThumbs((prev) => ({ ...prev, [n]: url }))
      }
      pdf.destroy()
    } finally {
      if (renderSeq.current === seq) setRendering(false)
    }
  }

  /** Apply an organize edit, then persist the choices for this document so
   *  another rebuild (or a later visit with the same PDF) needs no re-entry. */
  function editPage(source: number, patch: Partial<PageEdit>) {
    const next = pages.map((p) => (p.source === source ? { ...p, ...patch } : p))
    setPages(next)
    persistOrganize(next)
  }

  function movePage(source: number, dir: -1 | 1) {
    const live = pages.filter((p) => !p.deleted)
    const at = live.findIndex((p) => p.source === source)
    const to = at + dir
    if (at < 0 || to < 0 || to >= live.length) return
    const reordered = [...live]
    const [moved] = reordered.splice(at, 1)
    reordered.splice(to, 0, moved)
    // Keep deleted pages in place at the tail so they can be restored.
    const next = [...reordered, ...pages.filter((p) => p.deleted)]
    setPages(next)
    persistOrganize(next)
  }

  function persistOrganize(nextPages: PageEdit[]) {
    if (!doc) return
    const rotate: Record<string, number> = {}
    const deleted: number[] = []
    for (const p of nextPages) {
      if (p.rotate) rotate[String(p.source)] = p.rotate
      if (p.deleted) deleted.push(p.source)
    }
    const next: StoredOrganize = {
      docName: doc.name,
      docPages: pageCount,
      order: nextPages.filter((p) => !p.deleted).map((p) => p.source),
      rotate,
      deleted,
    }
    organizeRef.current = next
    set({ organize: next })
  }

  /** Rebuild the PDF with the current page order, rotation and deletions. */
  async function rebuild() {
    if (!docBytes || !doc) return
    const live = pages.filter((p) => !p.deleted)
    if (live.length === 0) {
      setError('Every page is marked for deletion — nothing would remain. Restore a page or split instead.')
      return
    }
    setBuilding(true)
    setError(null)
    try {
      const { degrees, PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(docBytes, { ignoreEncryption: true })
      const out = await PDFDocument.create()
      const copied = await out.copyPages(src, live.map((p) => p.source - 1))
      for (let i = 0; i < copied.length; i++) {
        const edit = live[i]
        const total = (copied[i].getRotation().angle + edit.rotate) % 360
        copied[i].setRotation(degrees(total))
        out.addPage(copied[i])
      }
      const bytes = await out.save()
      const blob = pdfToBlob(bytes)
      const base = doc.name.replace(/\.pdf$/i, '')
      const result: PdfResult = {
        blob,
        name: `${base}-organized.pdf`,
        pages: live.length,
        previewUrl: null,
        sig: pagesSig,
      }
      setOrganizeResult(result)
      // Proof before the download click: render the rebuilt file's first page.
      void renderFirstPageUrl(bytes).then((url) => {
        if (url) setOrganizeResult((prev) => (prev === result ? { ...result, previewUrl: url } : prev))
      })
    } catch {
      setError('Rebuilding failed — if this PDF is encrypted or unusual, try the Split tab with a page range.')
    } finally {
      setBuilding(false)
    }
  }

  async function merge() {
    setMerging(true)
    setError(null)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const out = await PDFDocument.create()
      for (const item of items) {
        const src = await PDFDocument.load(item.bytes, { ignoreEncryption: true })
        const copied = await out.copyPages(src, src.getPageIndices())
        for (const page of copied) out.addPage(page)
      }
      const bytes = await out.save()
      const blob = pdfToBlob(bytes)
      const name = mergeName.endsWith('.pdf') ? mergeName : `${mergeName || 'merged'}.pdf`
      const result: PdfResult = { blob, name, pages: out.getPageCount(), previewUrl: null }
      setMergeResult(result)
      // Proof before the download click: render the merged file's first page.
      void renderFirstPageUrl(bytes).then((url) => {
        if (url) setMergeResult((prev) => (prev === result ? { ...result, previewUrl: url } : prev))
      })
    } catch {
      setError('Merging failed — one of these PDFs may be encrypted or corrupted.')
    } finally {
      setMerging(false)
    }
  }

  async function runExtract() {
    if (!docBytes || !doc) return
    setError(null)
    setSplitsBusy(true)
    setSplitPreview(null)
    try {
      const indices = parseRanges(ranges, pageCount)
      const { PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(docBytes, { ignoreEncryption: true })
      const out = await PDFDocument.create()
      const copied = await out.copyPages(src, indices.map((i) => i - 1))
      for (const page of copied) out.addPage(page)
      const bytes = await out.save()
      const blob = pdfToBlob(bytes)
      const base = doc.name.replace(/\.pdf$/i, '')
      setSplitResults([{ name: `${base}-extract.pdf`, blob }])
      // Proof before the download click: render the extracted file's first page.
      void renderFirstPageUrl(bytes).then((url) => {
        if (url) setSplitPreview(url)
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not extract that range.')
    } finally {
      setSplitsBusy(false)
    }
  }

  /** Split every N pages, or into single pages (N = 1). */
  async function runSplitEvery() {
    if (!docBytes || !doc) return
    const n = Math.max(1, Math.floor(Number(splitEvery) || 0))
    if (!Number.isFinite(n) || n < 1) {
      setError('Pages per file must be 1 or more.')
      return
    }
    setError(null)
    setSplitsBusy(true)
    setSplitPreview(null)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(docBytes, { ignoreEncryption: true })
      const base = doc.name.replace(/\.pdf$/i, '')
      const out: SplitResult[] = []
      const width = String(pageCount).length
      for (let start = 0; start < pageCount; start += n) {
        const end = Math.min(start + n, pageCount)
        const part = await PDFDocument.create()
        const copied = await part.copyPages(src, Array.from({ length: end - start }, (_, i) => start + i))
        for (const page of copied) part.addPage(page)
        const from = String(start + 1).padStart(width, '0')
        const to = String(end).padStart(width, '0')
        out.push({ name: `${base}-p${from}${end - start > 1 ? `-${to}` : ''}.pdf`, blob: pdfToBlob(await part.save()) })
      }
      setSplitResults(out)
      if (out.length > 0) {
        // Proof: the first part's first page, rendered before any download.
        const firstBytes = new Uint8Array(await out[0].blob.arrayBuffer())
        void renderFirstPageUrl(firstBytes).then((url) => {
          if (url) setSplitPreview(url)
        })
      }
    } catch {
      setError('Splitting failed — this PDF may be encrypted or corrupted.')
    } finally {
      setSplitsBusy(false)
    }
  }

  // ------------------------------------------------------------------ idle
  if (mode === 'idle') {
    return (
      <div>
        <DropZone
          onFiles={handleFiles}
          accept=".pdf,application/pdf"
          title="Drop one PDF to organize or split — or several to merge"
          hint="One PDF opens the page workspace; two or more queue up for merging. Nothing is uploaded."
        />
        {busyText && (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {busyText}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <PrivacyStrip detail="Your settings stay in this browser (sow-pdf-settings-v1); your PDFs never do." />
      </div>
    )
  }

  // ----------------------------------------------------------------- merge
  if (mode === 'merge') {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
          <div className="flex min-w-0 items-center gap-3">
            <Files className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {items.length} documents · {items.reduce((s, i) => s + i.pages, 0)} pages total
              </p>
              <p className="text-xs text-muted-foreground">Pages are appended in this order; drag is not needed — use the arrows.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={mergeName}
              onChange={(e) => set({ mergeName: e.target.value })}
              aria-label="Merged file name"
              className="h-9 w-44"
            />
            <Button size="sm" onClick={merge} disabled={merging || items.length < 2}>
              {merging ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Files className="size-4" aria-hidden="true" />}
              {merging ? 'Merging…' : 'Merge PDFs'}
            </Button>
            <TwoStepClear
              question="Remove the loaded PDFs and the merged result?"
              onErase={reset}
              trigger={<><RefreshCw className="size-4" aria-hidden="true" /> Start over</>}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        {items.some((i) => i.encrypted) && (
          <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
            {items.filter((i) => i.encrypted).map((i) => i.name).join(', ')} {items.filter((i) => i.encrypted).length === 1 ? 'is' : 'are'} password-protected — merging may produce unreadable pages. Unlock the file(s) first.
          </p>
        )}

        <div className="mt-4 rounded-xl border" data-testid="pdf-merge-list">
          <ul className="divide-y text-sm">
            {items.map((it, idx) => (
              <li key={`${it.name}-${idx}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {idx + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-xs">{it.name}</span>
                    <span className="text-xs text-muted-foreground">{it.pages} pages · {formatBytes(it.size)}</span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <Button size="sm" variant="ghost" aria-label={`Move ${it.name} up`} disabled={idx === 0}
                    onClick={() => {
                      setMergeResult(null)
                      setItems((prev) => {
                        const next = [...prev]; const [m] = next.splice(idx, 1); next.splice(idx - 1, 0, m); return next
                      })
                    }}>
                    <ChevronsUpDown className="size-3.5 rotate-180" aria-hidden="true" />
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`Move ${it.name} down`} disabled={idx === items.length - 1}
                    onClick={() => {
                      setMergeResult(null)
                      setItems((prev) => {
                        const next = [...prev]; const [m] = next.splice(idx, 1); next.splice(idx + 1, 0, m); return next
                      })
                    }}>
                    <ChevronsUpDown className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`Remove ${it.name}`}
                    onClick={() => {
                      setMergeResult(null)
                      setItems((prev) => prev.filter((_, i) => i !== idx))
                    }}>
                    <X className="size-3.5" aria-hidden="true" />
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <DropZone
          onFiles={handleFiles}
          accept=".pdf,application/pdf"
          compact
          title="Add more PDFs"
          hint="They are appended to the end of the list."
        />

        {mergeResult && (
          <section className="mt-4 rounded-xl border bg-card p-4" aria-label="Merged PDF result" data-testid="pdf-merge-result">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium" aria-live="polite">
                {items.length} documents merged into {mergeResult.pages} pages · {formatBytes(mergeResult.blob.size)}
              </p>
              <Button size="sm" onClick={() => downloadBlob(mergeResult.blob, mergeResult.name)}>
                <FileDown className="size-4" aria-hidden="true" /> Download {mergeResult.name}
              </Button>
            </div>
            {mergeResult.previewUrl && (
              <img
                src={mergeResult.previewUrl}
                alt={`First page of ${mergeResult.name}`}
                className="mt-3 max-h-72 rounded-lg border bg-muted object-contain"
              />
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              First page of the merged file, rendered before the download. The documents stay loaded — change the name or the order and run it again.
            </p>
            <NextSteps />
          </section>
        )}

        <PrivacyStrip detail="Your settings stay in this browser (sow-pdf-settings-v1); your PDFs never do." />
      </div>
    )
  }

  // ------------------------------------------------------------- workspace
  const liveCount = pages.filter((p) => !p.deleted).length
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex min-w-0 items-center gap-3">
          <Files className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{doc?.name}</p>
            <p className="text-xs text-muted-foreground">
              {pageCount} pages · {formatBytes(doc?.size ?? 0)} · {liveCount} kept{pages.some((p) => p.rotate) ? ' · rotations pending' : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={rebuild} disabled={building}>
            {building ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Files className="size-4" aria-hidden="true" />}
            {building ? 'Rebuilding…' : 'Rebuild PDF'}
          </Button>
          <TwoStepClear
            question="Remove this PDF and all results?"
            onErase={reset}
            trigger={<><RefreshCw className="size-4" aria-hidden="true" /> Start over</>}
          />
        </div>
      </div>

      <div className="mt-4 flex gap-1 rounded-xl border bg-card p-1" role="group" aria-label="Single-document tools">
        {(['organize', 'split'] as const).map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              tab === t ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted/60'
            }`}
          >
            {t === 'organize' ? 'Organize pages' : 'Split & extract'}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {tab === 'organize' && (
        <div className="mt-4" data-testid="pdf-thumb-row">
          {busyText && (
            <p className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> {busyText}
            </p>
          )}
          {thumbTotal < pageCount && !rendering && (
            <Button size="sm" variant="outline" onClick={renderAllThumbs} className="mb-3">
              <RefreshCw className="size-3.5" aria-hidden="true" /> Load all {pageCount} pages
            </Button>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5" data-testid="pdf-pages">
            {pages.map((p, order) => {
              const liveOrder = pages.slice(0, order).filter((q) => !q.deleted).length + 1
              return (
                <figure
                  key={p.source}
                  className={`rounded-xl border bg-card p-2 transition-opacity ${p.deleted ? 'opacity-40' : ''}`}
                >
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                    {thumbs[p.source] ? (
                      <img
                        src={thumbs[p.source]}
                        alt={`Page ${p.source} thumbnail`}
                        className={`max-h-full max-w-full ${p.rotate ? '' : ''}`}
                        style={{ transform: `rotate(${p.rotate}deg)` }}
                      />
                    ) : (
                      <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
                    )}
                  </div>
                  <figcaption className="mt-1.5 flex items-center justify-between gap-1 text-xs text-muted-foreground">
                    <span className="font-mono">p{p.source}</span>
                    <span>{p.deleted ? 'deleted' : `#${liveOrder}`}{p.rotate ? ` · ${p.rotate}°` : ''}</span>
                  </figcaption>
                  <div className="mt-1 flex flex-wrap gap-0.5">
                    <Button size="sm" variant="ghost" className="h-9 px-2" aria-label={`Rotate page ${p.source}`}
                      onClick={() => editPage(p.source, { rotate: (p.rotate + 90) % 360 })}>
                      <RotateCw className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-9 px-2" aria-label={`Move page ${p.source} earlier`}
                      data-testid={`pdf-thumb-move-left-${p.source}`}
                      disabled={p.deleted || liveOrder === 1} onClick={() => movePage(p.source, -1)}>
                      <ArrowLeft className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-9 px-2" aria-label={`Move page ${p.source} later`}
                      data-testid={`pdf-thumb-move-right-${p.source}`}
                      disabled={p.deleted || liveOrder === liveCount} onClick={() => movePage(p.source, 1)}>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" className="ml-auto h-9 px-2"
                      aria-label={p.deleted ? `Restore page ${p.source}` : `Delete page ${p.source}`}
                      onClick={() => editPage(p.source, { deleted: !p.deleted })}>
                      {p.deleted ? <RefreshCw className="size-3.5" aria-hidden="true" /> : <Trash2 className="size-3.5" aria-hidden="true" />}
                    </Button>
                  </div>
                </figure>
              )
            })}
          </div>
          {organizeResult && (
            <section className="mt-4 rounded-xl border bg-card p-4" aria-label="Rebuilt PDF result" data-testid="pdf-organize-result">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium" aria-live="polite">
                  Rebuilt {organizeResult.pages} pages · {formatBytes(organizeResult.blob.size)}
                </p>
                <Button size="sm" onClick={() => downloadBlob(organizeResult.blob, organizeResult.name)}>
                  <FileDown className="size-4" aria-hidden="true" /> Download {organizeResult.name}
                </Button>
              </div>
              {organizeResult.sig !== undefined && organizeResult.sig !== pagesSig && (
                <p className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                  The grid has changed since this rebuild — run it again to include the newer edits.
                </p>
              )}
              {organizeResult.previewUrl && (
                <img
                  src={organizeResult.previewUrl}
                  alt={`First page of ${organizeResult.name}`}
                  className="mt-3 max-h-72 rounded-lg border bg-muted object-contain"
                />
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                First page of the rebuilt file, rendered before the download — the thumbnail grid above is the live proof of every edit. Keep editing and rebuild again; the pages stay loaded.
              </p>
              <NextSteps />
            </section>
          )}
          <PrivacyStrip detail="Your settings stay in this browser (sow-pdf-settings-v1); your PDFs never do." />
        </div>
      )}

      {tab === 'split' && (
        <div className="mt-4 grid gap-4">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Split mode">
            {(['ranges', 'every'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={splitMode === m}
                onClick={() => set({ splitMode: m })}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  splitMode === m ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:bg-muted'
                }`}
              >
                {m === 'ranges' ? 'Extract pages by range' : 'Split every N pages'}
              </button>
            ))}
          </div>

          {splitMode === 'ranges' && (
            <section className="rounded-xl border bg-card p-4" aria-label="Extract a page range">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Scissors className="size-4 text-primary" aria-hidden="true" /> Extract pages
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Ranges like <code className="rounded bg-muted px-1">1-3, 7, 12-</code> — open ends run to page {pageCount}.
              </p>
              <Input
                value={ranges}
                onChange={(e) => setRanges(e.target.value)}
                placeholder={`1-${pageCount}`}
                aria-label="Pages to extract"
                data-testid="pdf-range-input"
                className="mt-3 font-mono"
              />
              {ranges.trim() === '' ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Type a range and this counts the pages it selects — extraction takes them in document order, not the organize-tab order.
                </p>
              ) : rangeInfo.error ? (
                <p role="alert" data-testid="pdf-range-error" className="mt-2 text-xs text-destructive">
                  {rangeInfo.error}
                </p>
              ) : (
                <p data-testid="pdf-range-count" className="mt-2 text-xs font-medium text-primary">
                  {rangeInfo.count} of {pageCount} pages selected.
                </p>
              )}
              <Button size="sm" className="mt-3" onClick={runExtract} disabled={splitsBusy}>
                {splitsBusy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Scissors className="size-4" aria-hidden="true" />}
                Extract selected pages
              </Button>
            </section>
          )}
          {splitMode === 'every' && (
            <section className="rounded-xl border bg-card p-4" aria-label="Split into parts">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Files className="size-4 text-primary" aria-hidden="true" /> Split every N pages
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Cut the document into parts of N pages (1 = every page becomes its own PDF).
              </p>
              <Input
                value={splitEvery}
                onChange={(e) => set({ splitEvery: e.target.value })}
                inputMode="numeric"
                aria-label="Pages per file"
                className="mt-3"
              />
              <Button size="sm" className="mt-3" onClick={runSplitEvery} disabled={splitsBusy}>
                {splitsBusy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Files className="size-4" aria-hidden="true" />}
                Split into parts
              </Button>
            </section>
          )}

          {splitResults && (
            <section className="rounded-xl border bg-card p-4" data-testid="pdf-split-results">
              <p className="text-sm font-medium" aria-live="polite">
                {splitResults.length === 1
                  ? 'Your extracted PDF is ready.'
                  : `Split into ${splitResults.length} files — download them one by one or all as a ZIP.`}
              </p>
              {splitPreview && (
                <img
                  src={splitPreview}
                  alt={`First page of ${splitResults[0].name}`}
                  className="mt-3 max-h-72 rounded-lg border bg-muted object-contain"
                />
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                First page of {splitResults[0].name}, rendered before the download — run either split again any time, the document stays loaded.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <DownloadAllButton files={splitResults} archiveName={`${doc?.name.replace(/\.pdf$/i, '') ?? 'split'}-parts.zip`} />
                {splitResults.map((r) => (
                  <Button key={r.name} size="sm" variant="outline" onClick={() => downloadBlob(r.blob, r.name)}>
                    <FileDown className="size-3.5" aria-hidden="true" /> {r.name} · {formatBytes(r.blob.size)}
                  </Button>
                ))}
              </div>
              <NextSteps />
            </section>
          )}
          <PrivacyStrip detail="Your settings stay in this browser (sow-pdf-settings-v1); your PDFs never do." />
        </div>
      )}
    </div>
  )
}
