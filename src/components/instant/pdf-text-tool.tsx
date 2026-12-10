'use client'

// PDF Text Extractor — pull the text out of any PDF, in layout mode (pdf.js's
// line breaks kept) or plain mode (one continuous flow), for every page or a
// typed range, then copy it or download it as a .txt. The extraction runs on
// pdf.js on this device; the PDF is never uploaded.

import { useCallback, useMemo, useRef, useState } from 'react'
import { Copy, Check, FileDown, FileText, Loader2, ScanText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { parseRanges } from '@/components/instant/pdf-tool'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { cn } from '@/lib/utils'

interface PageText {
  page: number
  text: string
}

interface PdfTextSettings {
  /** How line structure is emitted: layout keeps pdf.js's line breaks,
   *  plain collapses them into a continuous flow. */
  mode: 'plain' | 'layout'
  /** Page range expression, empty = every page ("1-3, 7, 12-"). */
  range: string
}

const DEFAULTS: PdfTextSettings = { mode: 'layout', range: '' }

// pdf.js parses the whole document into this tab and keeps it while walking
// every page — 100 MB per file, matching the other PDF tools here.
const PDF_CAP_BYTES = 100 * 1024 ** 2

export function PdfTextTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [pages, setPages] = useState<PageText[]>([])
  const [done, setDone] = useState(0)
  const [total, setTotal] = useState(0)
  const [extracting, setExtracting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  // Settings memory (sow-pdftext-settings-v1): extraction mode and page
  // range persist, so another run never re-enters them. The PDF itself and
  // the extracted text never persist.
  const [settings, set] = useToolSettings<PdfTextSettings>('pdftext', DEFAULTS)
  const { mode, range } = settings
  const seqRef = useRef(0)

  const extract = useCallback(async (target: File, extractMode: 'plain' | 'layout', extractRange: string) => {
    const seq = ++seqRef.current
    setExtracting(true)
    setError(null)
    setCopied(false)
    setPages([])
    setDone(0)
    setTotal(0)
    try {
      const pdfjs = await getPdfjs()
      const doc = await pdfjs.getDocument({ data: await fileToPdfData(target), isEvalSupported: false }).promise
      setPageCount(doc.numPages)
      // The range is validated here, where the real page count is known.
      let list: number[]
      try {
        list = extractRange.trim()
          ? parseRanges(extractRange, doc.numPages)
          : Array.from({ length: doc.numPages }, (_, i) => i + 1)
      } catch (pe) {
        setError(pe instanceof Error ? pe.message : 'That page range does not parse.')
        setExtracting(false)
        return
      }
      setTotal(list.length)
      const out: PageText[] = []
      for (const n of list) {
        if (seqRef.current !== seq) { void doc.destroy(); return }
        const page = await doc.getPage(n)
        const items = await page.getTextContent()
        // Rebuild reading order: pdf.js emits items in layout order with
        // hasEOL markers — join and honor them so paragraphs survive.
        let text = ''
        for (const item of items.items) {
          if ('str' in item) {
            text += item.str
            if (item.hasEOL) text += '\n'
          }
        }
        page.cleanup()
        if (extractMode === 'plain') {
          // Plain mode: one continuous flow — line breaks and repeated
          // spaces collapse so the text pastes cleanly anywhere.
          text = text.replace(/[ \t]*\n[ \t]*/g, ' ').replace(/[ \t]{2,}/g, ' ').trim()
        } else {
          text = text.replace(/[ \t]+\n/g, '\n').trim()
        }
        if (seqRef.current !== seq) { void doc.destroy(); return }
        out.push({ page: n, text })
        setPages([...out])
        setDone(out.length)
      }
      void doc.destroy()
    } catch {
      setError('Could not extract text — the PDF may be encrypted, scanned (image-only), or corrupted.')
    } finally {
      if (seqRef.current === seq) setExtracting(false)
    }
  }, [])

  function reset() {
    seqRef.current += 1
    setFile(null)
    setPages([])
    setDone(0)
    setTotal(0)
    setPageCount(0)
    setError(null)
    setCopied(false)
  }

  // Live range feedback against the loaded document's page count.
  const rangeInfo = useMemo<{ count: number | null; error: string | null }>(() => {
    if (!range.trim() || pageCount === 0) return { count: null, error: null }
    try {
      return { count: parseRanges(range, pageCount).length, error: null }
    } catch (e) {
      return { count: null, error: e instanceof Error ? e.message : 'That range does not parse.' }
    }
  }, [range, pageCount])

  const allText = pages.map((p) => p.text).join('\n\n')
  const totalChars = pages.reduce((s, p) => s + p.text.length, 0)
  const isScanned = !extracting && total > 0 && done === total && totalChars === 0

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(allText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('The browser blocked clipboard access — select the text below and copy it manually.')
    }
  }

  function downloadTxt(perPage: boolean) {
    const base = file?.name.replace(/\.pdf$/i, '') ?? 'pdf'
    if (perPage) {
      const blob = new Blob([pages.map((p) => `--- Page ${p.page} ---\n\n${p.text}`).join('\n\n\n')], { type: 'text/plain;charset=utf-8' })
      downloadBlob(blob, `${base}-text.txt`)
    } else {
      const blob = new Blob([allText], { type: 'text/plain;charset=utf-8' })
      downloadBlob(blob, `${base}-text.txt`)
    }
  }

  if (!file) {
    return (
      <div>
        <DropZone
          onFiles={(files) => {
            const pdf = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
            if (!pdf) {
              setError('Drop a .pdf file — this tool extracts text from PDF documents only.')
              return
            }
            if (pdf.size > PDF_CAP_BYTES) {
              setError(
                `That PDF is ${formatBytes(pdf.size)} — this page caps at 100 MB per PDF, because pdf.js parses the whole document into this tab and walks every page. Split the file with a desktop tool first.`,
              )
              return
            }
            setFile(pdf)
            void extract(pdf, mode, range)
          }}
          accept=".pdf,application/pdf"
          title="Drop a PDF to pull out its text"
          hint="Every page is read on this device with pdf.js — copy the result or save it as .txt."
        />
        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <PrivacyStrip detail="Text extraction happens locally with pdf.js. Your mode and page-range choices stay in this browser (sow-pdftext-settings-v1); the PDF never leaves this browser tab." />
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex min-w-0 items-center gap-3">
          <ScanText className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p aria-live="polite" className="text-xs text-muted-foreground">
              {extracting
                ? `Extracting — page ${done} of ${total || pageCount}…`
                : `${pageCount} pages · ${totalChars.toLocaleString()} characters · ${formatBytes(file.size)}`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={copyAll} disabled={extracting || totalChars === 0}>
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy all'}
          </Button>
          <Button size="sm" onClick={() => downloadTxt(false)} disabled={extracting || totalChars === 0}>
            <FileDown className="size-4" aria-hidden="true" /> Continuous .txt
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadTxt(true)} disabled={extracting || totalChars === 0}>
            <FileDown className="size-4" aria-hidden="true" /> Page-marked .txt
          </Button>
          <Button size="sm" variant="outline" onClick={reset}>Start over</Button>
        </div>
      </div>
      {/* Screen-reader announcement for the copy button's flip — the visible
          button label changes, but a polite status line makes it explicit. */}
      <p role="status" aria-live="polite" className="sr-only">
        {copied ? 'All extracted text copied to the clipboard' : ''}
      </p>

      {/* Extraction settings — persisted (sow-pdftext-settings-v1), so the
          next run uses them as-is; Extract again re-runs on the loaded file. */}
      <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-3 rounded-xl border bg-card p-4">
        <div className="min-w-48 space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Extraction mode</p>
          <div className="flex gap-1.5" role="group" aria-label="Extraction mode">
            {(['layout', 'plain'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => set({ mode: m })}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  mode === m ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:bg-muted',
                )}
              >
                {m === 'layout' ? 'Layout' : 'Plain'}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {mode === 'layout'
              ? 'Keeps the line breaks pdf.js finds — good for reading.'
              : 'Collapses line breaks into one continuous flow — good for pasting.'}
          </p>
        </div>
        <div className="min-w-48 space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Pages</p>
          <Input
            value={range}
            onChange={(e) => set({ range: e.target.value })}
            placeholder="All pages"
            aria-label="Pages to extract"
            className="h-9 w-44 font-mono"
          />
          {rangeInfo.error ? (
            <p role="alert" className="text-xs text-destructive">{rangeInfo.error}</p>
          ) : rangeInfo.count !== null ? (
            <p className="text-xs font-medium text-primary">{rangeInfo.count} of {pageCount} pages selected.</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Ranges like <code className="rounded bg-muted px-1">1-3, 7, 12-</code>; empty = every page.
            </p>
          )}
        </div>
        <Button
          size="sm"
          variant="outline"
          className="min-h-11 self-center"
          onClick={() => { if (file) void extract(file, mode, range) }}
          disabled={extracting || !file}
        >
          {extracting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ScanText className="size-4" aria-hidden="true" />}
          {extracting ? 'Extracting…' : 'Extract again'}
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {isScanned && (
        <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          No text found — this PDF looks scanned (image-only pages). Text extraction needs a text layer; OCR is not part of this tool.
        </p>
      )}

      {pages.length > 0 && (
        <div tabIndex={0} aria-label="Extracted PDF text by page, scrollable" aria-live="polite" className="mt-4 max-h-[28rem] space-y-3 overflow-y-auto rounded-xl border p-4" data-testid="pdf-text-output">
          {pages.map((p) => (
            <article key={p.page} className="rounded-lg border bg-card">
              <header className="flex items-center justify-between border-b px-3 py-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <FileText className="size-3.5" aria-hidden="true" /> Page {p.page}
                </span>
                <span className="text-xs text-muted-foreground">{p.text.length.toLocaleString()} chars</span>
              </header>
              {p.text ? (
                <p tabIndex={0} aria-label={`Page ${p.page} text, scrollable`} className="max-h-40 overflow-y-auto whitespace-pre-wrap px-3 py-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
              ) : (
                <p className="px-3 py-2 text-xs italic text-muted-foreground">No text on this page (likely an image or a blank page).</p>
              )}
            </article>
          ))}
        </div>
      )}

      <PrivacyStrip detail="Your PDF is parsed in this tab by pdf.js. Nothing is uploaded; the settings above persist in this browser (sow-pdftext-settings-v1) — the text and the PDF never do." />
    </div>
  )
}
