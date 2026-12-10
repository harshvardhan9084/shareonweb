'use client'

// PDF Viewer — open a PDF and read it right here: page navigation, zoom,
// rotation, and a whole-document search that tells you which pages contain
// what. Rendering happens with pdf.js on this device; the file is never sent
// anywhere.

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ChevronLeft, ChevronRight, FileDown, Images, Loader2, RotateCw, Search, ZoomIn, ZoomOut,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { cn } from '@/lib/utils'
import type { PDFDocumentProxy } from 'pdfjs-dist'

interface Hit { page: number; count: number }

const SCALE_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3]

/** View preferences worth remembering across documents and visits. There is
 *  no spread mode in this viewer (single-page flow), so none is stored. */
interface PdfViewSettings {
  /** Index into SCALE_STEPS, the zoom used when fit-width is off. */
  scaleIdx: number
  /** Fit the page to the stage width instead of a fixed zoom. */
  fitWidth: boolean
  /** Whether the thumbnail rail is open. */
  railOpen: boolean
}

const DEFAULTS: PdfViewSettings = { scaleIdx: 2, fitWidth: true, railOpen: true }

/** Thumbnails render one at a time (concurrency 1) at a small fixed width;
 *  the first THUMB_CAP pages are pre-drawn, anything past that renders when
 *  the page is opened. Keeps the memory story honest for 500-page files. */
const THUMB_CAP = 120
const THUMB_WIDTH = 132

export function PdfViewTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState(0)
  const [current, setCurrent] = useState(1)
  // View prefs persist (sow-pdfview-settings-v1): zoom, fit-width and the
  // thumbnail rail survive the tab and carry to the next document. The PDF
  // itself never persists.
  const [settings, setSettings] = useToolSettings<PdfViewSettings>('pdfview', DEFAULTS)
  const { scaleIdx, fitWidth, railOpen } = settings
  const [viewRotate, setViewRotate] = useState(0)
  const [rendering, setRendering] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [jump, setJump] = useState('')

  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [searching, setSearching] = useState(false)

  const [thumbs, setThumbs] = useState<Record<number, string>>({})

  const docRef = useRef<PDFDocumentProxy | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const seqRef = useRef(0)
  const thumbsRef = useRef<Record<number, string>>({})
  const thumbUrlsRef = useRef<string[]>([])
  const thumbLoopRef = useRef(0)

  useEffect(() => () => { void docRef.current?.destroy() }, [])

  const clearThumbs = useCallback(() => {
    thumbLoopRef.current += 1
    for (const url of thumbUrlsRef.current) URL.revokeObjectURL(url)
    thumbUrlsRef.current = []
    thumbsRef.current = {}
    setThumbs({})
  }, [])

  useEffect(() => clearThumbs, [clearThumbs])

  async function handleFiles(files: File[]) {
    const pdf = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
    if (!pdf) {
      setError('Drop a .pdf file — this viewer opens PDF documents only.')
      return
    }
    setError(null)
    setHits(null)
    setQuery('')
    setCurrent(1)
    setViewRotate(0)
    // Zoom, fit-width and the rail are persisted view prefs — they carry
    // over instead of resetting per document.
    setFile(pdf)
    clearThumbs()
    setPages(0) // gates the render/thumbnail effects until the new doc is ready
    try {
      const pdfjs = await getPdfjs()
      const doc = await pdfjs.getDocument({ data: await fileToPdfData(pdf), isEvalSupported: false }).promise
      void docRef.current?.destroy()
      docRef.current = doc
      setPages(doc.numPages)
    } catch {
      setError('Could not open that PDF — it may be encrypted (password-protected) or corrupted.')
      setFile(null)
    }
  }

  /** Render the current page into the canvas at the current zoom. */
  const renderPage = useCallback(async (doc: PDFDocumentProxy, pageIdx: number, scale: number, rotation: number) => {
    const seq = ++seqRef.current
    setRendering(true)
    try {
      const page = await doc.getPage(pageIdx)
      // The view rotation is RELATIVE to the page's own /Rotate: a scanned
      // page with /Rotate 90 must stay upright at viewRotate 0 (thumbnails
      // already render that way), and negative results normalize back to 0-359.
      const combined = (((page.rotate + rotation) % 360) + 360) % 360
      const base = page.getViewport({ scale: 1, rotation: combined })
      // fit-width mode computes the scale from the visible stage width
      const stageW = stageRef.current ? stageRef.current.clientWidth - 24 : 800
      const effScale = fitWidth
        ? Math.min(4, Math.max(0.3, (stageW / base.width)))
        : scale
      const viewport = page.getViewport({ scale: effScale, rotation: combined })
      const canvas = canvasRef.current
      if (!canvas || seqRef.current !== seq) return
      const ctx = canvas.getContext('2d')!
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(viewport.width * dpr)
      canvas.height = Math.floor(viewport.height * dpr)
      canvas.style.width = `${Math.floor(viewport.width)}px`
      canvas.style.height = `${Math.floor(viewport.height)}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      await page.render({ canvasContext: ctx, viewport }).promise
      page.cleanup()
    } finally {
      if (seqRef.current === seq) setRendering(false)
    }
  }, [fitWidth])

  useEffect(() => {
    const doc = docRef.current
    if (!doc || !file || pages === 0) return
    void renderPage(doc, current, SCALE_STEPS[scaleIdx], viewRotate)
  }, [current, scaleIdx, viewRotate, fitWidth, railOpen, renderPage, file, pages])

  // Re-fit on window resize while in fit-width mode. Resize events fire in a
  // burst while a window is dragged; each renderPage call redraws the whole
  // page, so the events coalesce into one trailing render 150ms after the
  // last event — the canvas follows the size instead of racing it.
  useEffect(() => {
    if (!fitWidth) return
    let timer: ReturnType<typeof setTimeout> | null = null
    const onResize = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        timer = null
        const doc = docRef.current
        if (doc) void renderPage(doc, current, SCALE_STEPS[scaleIdx], viewRotate)
      }, 150)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      if (timer) clearTimeout(timer)
    }
  }, [fitWidth, current, scaleIdx, viewRotate, railOpen, renderPage])

  /** Render one low-scale page thumbnail into a small blob URL. One page's
   *  bitmap lives in memory at a time; the loop is strictly sequential. */
  const renderThumb = useCallback(async (doc: PDFDocumentProxy, n: number): Promise<boolean> => {
    if (thumbsRef.current[n]) return true
    try {
      const page = await doc.getPage(n)
      const base = page.getViewport({ scale: 1 })
      const scale = Math.min(1, THUMB_WIDTH / base.width)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.floor(viewport.width))
      canvas.height = Math.max(1, Math.floor(viewport.height))
      const ctx = canvas.getContext('2d')
      if (!ctx) return false
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, viewport }).promise
      page.cleanup()
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) return false
      const url = URL.createObjectURL(blob)
      thumbUrlsRef.current.push(url)
      thumbsRef.current = { ...thumbsRef.current, [n]: url }
      setThumbs(thumbsRef.current)
      return true
    } catch {
      return false
    }
  }, [])

  // Sequential pre-render of the first THUMB_CAP thumbnails, one at a time,
  // only while the rail is open (closing the rail pauses the work). The
  // pages > 0 gate keeps it from touching a superseded document.
  useEffect(() => {
    const doc = docRef.current
    if (!doc || !file || !railOpen || pages === 0) return
    const run = ++thumbLoopRef.current
    void (async () => {
      const limit = Math.min(doc.numPages, THUMB_CAP)
      for (let n = 1; n <= limit; n++) {
        if (thumbLoopRef.current !== run) return
        const ok = await renderThumb(doc, n)
        if (!ok || thumbLoopRef.current !== run) return
      }
    })()
    return () => { thumbLoopRef.current += 1 }
  }, [file, railOpen, pages, renderThumb])

  // On-demand thumbnail: the page you are on gets drawn immediately, even
  // past the pre-render cap.
  useEffect(() => {
    const doc = docRef.current
    if (!doc || !file || !railOpen || pages === 0) return
    if (thumbsRef.current[current]) return
    void (async () => {
      await renderThumb(doc, current)
    })()
  }, [current, file, railOpen, pages, renderThumb])

  /** Scan every page's text content for the query. */
  async function runSearch() {
    const doc = docRef.current
    const q = query.trim().toLowerCase()
    if (!doc || !q) return
    setSearching(true)
    setError(null)
    try {
      const found: Hit[] = []
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n)
        const text = (await page.getTextContent()).items
          .map((it) => ('str' in it ? it.str : '')).join(' ')
          .toLowerCase()
        page.cleanup()
        let count = 0
        let at = text.indexOf(q)
        while (at !== -1) { count += 1; at = text.indexOf(q, at + q.length) }
        if (count > 0) found.push({ page: n, count })
        if (found.length >= 200) break
      }
      setHits(found)
      if (found.length > 0) setCurrent(found[0].page)
    } catch {
      setError('Search failed on this document — its text layer may be unusual.')
    } finally {
      setSearching(false)
    }
  }

  function go(target: string) {
    const n = parseInt(target, 10)
    if (!Number.isFinite(n) || n < 1 || n > pages) {
      setError(`Enter a page between 1 and ${pages}.`)
      return
    }
    setError(null)
    setCurrent(n)
  }

  if (!file) {
    return (
      <div>
        <DropZone
          onFiles={handleFiles}
          accept=".pdf,application/pdf"
          title="Drop a PDF to read it right here"
          hint="Page navigation, zoom, rotation and full-document search — the file never leaves this device."
        />
        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <PrivacyStrip detail="Rendering happens in this tab with pdf.js. The document is never uploaded — it cannot leave your browser." />
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">{pages} pages · {formatBytes(file.size)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => downloadBlob(file, file.name)}>
            <FileDown className="size-4" aria-hidden="true" /> Save a copy
          </Button>
          <Button size="sm" variant="outline" onClick={() => { void docRef.current?.destroy(); docRef.current = null; clearThumbs(); setFile(null); setPages(0); setHits(null); setQuery('') }}>
            Close
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2" role="toolbar" aria-label="Viewer controls">
        <Button size="sm" variant="ghost" aria-label="Previous page" disabled={current <= 1}
          onClick={() => setCurrent((c) => Math.max(1, c - 1))}>
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Button>
        <span className="flex items-center gap-1 text-sm">
          <Input
            value={jump || String(current)}
            onChange={(e) => setJump(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => { if (e.key === 'Enter') { go(jump || String(current)); setJump('') } }}
            onFocus={(e) => e.target.select()}
            onBlur={() => setJump('')}
            aria-label="Page number"
            className="h-8 w-16 text-center"
          />
          <span className="text-muted-foreground">/ {pages}</span>
        </span>
        <Button size="sm" variant="ghost" aria-label="Next page" disabled={current >= pages}
          onClick={() => setCurrent((c) => Math.min(pages, c + 1))}>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
        <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        <Button size="sm" variant="ghost" aria-label="Zoom out" disabled={fitWidth || scaleIdx === 0}
          onClick={() => setSettings({ scaleIdx: Math.max(0, scaleIdx - 1) })}>
          <ZoomOut className="size-4" aria-hidden="true" />
        </Button>
        <button
          type="button"
          onClick={() => setSettings({ fitWidth: !fitWidth })}
          className={`rounded-md px-2 py-1 text-xs font-medium ${fitWidth ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
          aria-pressed={fitWidth}
        >
          {fitWidth ? 'Fit width' : `${Math.round(SCALE_STEPS[scaleIdx] * 100)}%`}
        </button>
        <Button size="sm" variant="ghost" aria-label="Zoom in" disabled={fitWidth || scaleIdx === SCALE_STEPS.length - 1}
          onClick={() => setSettings({ scaleIdx: Math.min(SCALE_STEPS.length - 1, scaleIdx + 1) })}>
          <ZoomIn className="size-4" aria-hidden="true" />
        </Button>
        <Button size="sm" variant="ghost" aria-label="Rotate view"
          onClick={() => setViewRotate((r) => (r + 90) % 360)}>
          <RotateCw className="size-4" aria-hidden="true" />
        </Button>
        <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={railOpen}
          data-testid="pdfview-rail-toggle"
          onClick={() => setSettings({ railOpen: !railOpen })}
        >
          <Images className="size-4" aria-hidden="true" />
          Thumbnails
        </Button>
        <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void runSearch() }}
            placeholder="Find in document…"
            aria-label="Search the document"
            className="h-8 min-w-0 flex-1 sm:max-w-64"
          />
          <Button size="sm" variant="outline" onClick={() => void runSearch()} disabled={searching || !query.trim()}>
            {searching ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Search className="size-3.5" aria-hidden="true" />}
            Find
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {hits && (
        <div className="mt-3 rounded-xl border bg-card p-3" data-testid="pdf-search-hits">
          {hits.length === 0 ? (
            <p className="text-sm text-muted-foreground">No page contains “{query}”.</p>
          ) : (
            <>
              <p className="text-sm font-medium">
                {hits.length} page{hits.length === 1 ? '' : 's'} contain “{query}” — click a page to jump.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {hits.map((h) => (
                  <button
                    key={h.page}
                    type="button"
                    onClick={() => setCurrent(h.page)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      h.page === current ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    p{h.page} · {h.count}×
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className={cn('mt-3 flex gap-3', railOpen ? 'flex-col md:flex-row' : 'flex-col')}>
        {railOpen && (
          <nav aria-label="Page thumbnails" data-testid="pdfview-rail" className="shrink-0 md:w-44">
            <div className="flex gap-2 overflow-x-auto rounded-xl border bg-card p-2 md:max-h-[36rem] md:flex-col md:overflow-y-auto md:overflow-x-hidden">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => {
                const url = thumbs[n]
                const isActive = n === current
                return (
                  <button
                    key={n}
                    type="button"
                    data-testid={`pdfview-thumb-${n}`}
                    onClick={() => setCurrent(n)}
                    aria-label={`Go to page ${n}`}
                    aria-current={isActive ? 'true' : undefined}
                    className={cn(
                      'group relative w-24 shrink-0 rounded-md border p-1 transition-colors md:w-full',
                      isActive
                        ? 'border-primary bg-primary/10'
                        : 'border-transparent hover:bg-muted/60',
                    )}
                  >
                    {url ? (
                      <img src={url} alt="" className="h-auto w-full rounded-sm" loading="lazy" />
                    ) : (
                      <span className="flex aspect-[3/4] w-full items-center justify-center rounded-sm bg-muted/50 text-xs text-muted-foreground">
                        page {n}
                      </span>
                    )}
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-background/85 px-1 text-[10px] font-medium tabular-nums text-muted-foreground">
                      {n}
                    </span>
                  </button>
                )
              })}
            </div>
            {pages > THUMB_CAP && (
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                Thumbnails draw lazily, one page at a time: the first {THUMB_CAP} pre-render, and
                any page you open gets its thumbnail on the spot. Jumping still works past that.
              </p>
            )}
          </nav>
        )}
        <div ref={stageRef} role="status" className="mt-0 flex min-h-64 flex-1 justify-center overflow-auto rounded-xl border bg-muted/30 p-3">
          <div className="relative">
            <canvas ref={canvasRef} className="rounded-lg bg-white shadow-sm" aria-label={`Page ${current} of the PDF`} />
            {rendering && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
      </div>

      <PrivacyStrip detail="This viewer runs on pdf.js inside your browser tab. The document is never uploaded anywhere. Your zoom and layout choices stay in this browser (sow-pdfview-settings-v1); the document never does." />
    </div>
  )
}
