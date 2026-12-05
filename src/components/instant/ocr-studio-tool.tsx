'use client'

// OCR Studio — extract text from images and scanned PDFs with tesseract.js.
// The engine and its language data come from a CDN once and are cached by the
// browser afterwards; the images and scans themselves are decoded, rendered
// and read entirely in this tab. There is no upload code on the page.
//
// Pipeline per run: one worker per run with the selected languages joined by
// '+'; images are decoded with createImageBitmap onto a canvas and handed to
// tesseract as data URLs; PDF pages are rasterized by pdf.js at scale 2 and
// OCR'd straight from the rendered canvas. Files are processed one at a time
// so memory stays flat.

import { useCallback, useRef, useState } from 'react'
import { Check, Copy, FileDown, FileText, Loader2, ScanText, X } from 'lucide-react'
import { createWorker } from 'tesseract.js'
import type { LoggerMessage } from 'tesseract.js'
import { Button } from '@/components/ui/button'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { cn } from '@/lib/utils'

interface OcrLanguage {
  code: string
  label: string
}

const LANGS: OcrLanguage[] = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
  { code: 'ara', label: 'Arabic' },
  { code: 'chi_sim', label: 'Chinese Simplified' },
  { code: 'jpn', label: 'Japanese' },
]

const ACCEPT = 'image/png,image/jpeg,image/webp,image/bmp,image/tiff,application/pdf'
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/bmp', 'image/tiff'])
const PDF_PAGE_CAP = 8
const MAX_IMAGE_EDGE = 2600

// Human-readable lines for the engine's own status callbacks (loading core,
// loading traineddata, ...) — the raw statuses are lowercase kebab strings.
const ENGINE_STATUS: Record<string, string> = {
  'loading tesseract core': 'Loading the OCR engine…',
  'initializing tesseract': 'Starting the engine…',
  'loading language traineddata': 'Loading language data…',
  'initializing api': 'Preparing the reader…',
}

interface OcrPage {
  page: number
  text: string
  confidence: number | null
}

interface OcrFileResult {
  name: string
  size: number
  kind: 'image' | 'pdf'
  pages: OcrPage[]
  note?: string
  error?: string
}

type OcrWorker = Awaited<ReturnType<typeof createWorker>>

function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}

function accepted(file: File): boolean {
  return IMAGE_TYPES.has(file.type) || /\.(png|jpe?g|webp|bmp|tiff?)$/i.test(file.name) || isPdf(file)
}

/** Light cleanup: trim line-end whitespace and collapse runs of blank lines. */
function tidy(text: string): string {
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

function saneConfidence(value: number): number | null {
  return Number.isFinite(value) ? Math.round(value) : null
}

export function OcrStudioTool() {
  const [selected, setSelected] = useState<string[]>(['eng'])
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle')
  const [queued, setQueued] = useState(0)
  const [results, setResults] = useState<OcrFileResult[]>([])
  const [current, setCurrent] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [skippedNote, setSkippedNote] = useState<string | null>(null)
  const [cancelled, setCancelled] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)
  const runId = useRef(0)
  const workerRef = useRef<OcrWorker | null>(null)

  const run = useCallback(async (queue: File[], langs: string[]) => {
    if (langs.length === 0) {
      setError('Pick at least one language above, then drop the files again.')
      return
    }
    const id = ++runId.current
    setPhase('running')
    setQueued(queue.length)
    setResults([])
    setError(null)
    setSkippedNote(null)
    setCancelled(false)
    setProgress(null)
    setCurrent(null)
    setStatus('Loading the OCR engine…')
    setCopiedKey(null)
    setCopiedAll(false)

    const out: OcrFileResult[] = []
    const push = (result: OcrFileResult) => {
      out.push(result)
      setResults([...out])
    }

    try {
      const worker = await createWorker(langs.join('+'), undefined, {
        logger: (m: LoggerMessage) => {
          if (runId.current !== id) return
          if (m.status === 'recognizing text') {
            setStatus(null)
            setProgress(m.progress)
          } else {
            setProgress(null)
            setStatus(ENGINE_STATUS[m.status] ?? 'Working…')
          }
        },
      })
      workerRef.current = worker
      // Rendered canvases carry no DPI metadata; stating 300 avoids tesseract
      // guessing (and warning) per page.
      await worker.setParameters({ user_defined_dpi: '300' })

      for (let i = 0; i < queue.length; i++) {
        if (runId.current !== id) break
        const file = queue[i]
        const position = `file ${i + 1} of ${queue.length}`
        try {
          if (isPdf(file)) {
            const pdfjs = await getPdfjs()
            const doc = await pdfjs.getDocument({ data: await fileToPdfData(file), isEvalSupported: false }).promise
            const last = Math.min(doc.numPages, PDF_PAGE_CAP)
            const pages: OcrPage[] = []
            for (let n = 1; n <= last; n++) {
              if (runId.current !== id) break
              setCurrent(`${file.name} — page ${n} of ${last} · ${position}`)
              const page = await doc.getPage(n)
              const viewport = page.getViewport({ scale: 2 })
              const canvas = document.createElement('canvas')
              canvas.width = Math.floor(viewport.width)
              canvas.height = Math.floor(viewport.height)
              const ctx = canvas.getContext('2d')
              if (!ctx) throw new Error('Canvas is unavailable in this browser')
              ctx.fillStyle = '#ffffff' // scans may carry alpha; tesseract wants paper
              ctx.fillRect(0, 0, canvas.width, canvas.height)
              await page.render({ canvasContext: ctx, viewport }).promise
              page.cleanup()
              const { data } = await worker.recognize(canvas)
              pages.push({ page: n, text: tidy(data.text), confidence: saneConfidence(data.confidence) })
              setProgress(null)
            }
            void doc.destroy()
            if (runId.current !== id) break
            push({
              name: file.name,
              size: file.size,
              kind: 'pdf',
              pages,
              note:
                doc.numPages > PDF_PAGE_CAP
                  ? `Scanned the first ${PDF_PAGE_CAP} of ${doc.numPages} pages — split the PDF and run the rest.`
                  : undefined,
            })
          } else {
            setCurrent(`${file.name} · ${position}`)
            const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
            // Longest edge capped so a 50 MP photo cannot eat the tab's memory;
            // the downscaled canvas still reads like paper to tesseract.
            const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height))
            const canvas = document.createElement('canvas')
            canvas.width = Math.max(1, Math.round(bitmap.width * scale))
            canvas.height = Math.max(1, Math.round(bitmap.height * scale))
            const ctx = canvas.getContext('2d')
            if (!ctx) throw new Error('Canvas is unavailable in this browser')
            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
            bitmap.close()
            const dataUrl = canvas.toDataURL('image/png')
            const { data } = await worker.recognize(dataUrl)
            setProgress(null)
            if (runId.current !== id) break
            push({
              name: file.name,
              size: file.size,
              kind: 'image',
              pages: [{ page: 1, text: tidy(data.text), confidence: saneConfidence(data.confidence) }],
            })
          }
        } catch {
          if (runId.current !== id) break // a cancel rejects the in-flight recognize
          push({
            name: file.name,
            size: file.size,
            kind: isPdf(file) ? 'pdf' : 'image',
            pages: [],
            error: isPdf(file)
              ? 'This PDF could not be read — it may be encrypted, corrupted, or larger than this tab can hold.'
              : 'This image could not be decoded in this browser. PNG, JPG and WebP always work; TIFF and some BMP files do not — convert it first and try again.',
          })
        }
      }

      if (runId.current === id) {
        setPhase('done')
        setCurrent(null)
        setStatus(null)
        setProgress(null)
        if (out.length < queue.length) setCancelled(true)
      }
    } catch {
      if (runId.current === id) {
        setError('Could not load the OCR engine — the first run downloads it from a CDN, so a dropped connection stops it here. Nothing was uploaded; try again once the connection is back.')
        setPhase('idle')
        setCurrent(null)
        setStatus(null)
        setProgress(null)
      }
    } finally {
      const worker = workerRef.current
      workerRef.current = null
      if (worker) void worker.terminate().catch(() => {})
    }
  }, [])

  const onFiles = useCallback(
    (files: File[]) => {
      const usable = files.filter(accepted)
      if (usable.length === 0) {
        setError('None of those files are readable here — this tool takes PNG, JPG, WebP, BMP and TIFF images, and PDFs.')
        return
      }
      setSkippedNote(
        usable.length < files.length
          ? `${files.length - usable.length} of ${files.length} files skipped — not an image or PDF this browser can read.`
          : null,
      )
      void run(usable, selected)
    },
    [run, selected],
  )

  function cancelRun() {
    runId.current += 1
    const worker = workerRef.current
    workerRef.current = null
    if (worker) void worker.terminate().catch(() => {})
    setPhase('done')
    setCurrent(null)
    setStatus(null)
    setProgress(null)
    setCancelled(true)
  }

  function toggleLang(code: string) {
    setSelected((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]))
  }

  const fileText = (r: OcrFileResult): string =>
    r.pages
      .map((p) => (r.kind === 'pdf' ? `--- page ${p.page} ---\n\n${p.text}` : p.text))
      .join('\n\n')

  const allText = results.map(fileText).join('\n\n\n')

  const totalWords = results.reduce((s, r) => s + r.pages.reduce((a, p) => a + countWords(p.text), 0), 0)
  const totalChars = results.reduce((s, r) => s + r.pages.reduce((a, p) => a + p.text.length, 0), 0)
  const totalBytes = results.reduce((s, r) => s + r.size, 0)

  async function copyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setCopiedAll(key === '__all__')
      setTimeout(() => {
        setCopiedKey(null)
        setCopiedAll(false)
      }, 2000)
    } catch {
      setError('The browser blocked clipboard access — select the text below and copy it manually.')
    }
  }

  function downloadTxt() {
    const base = (results[0]?.name ?? 'ocr').replace(/\.[^.]+$/, '')
    const body = results
      .map((r) =>
        r.pages
          .map((p) => `--- ${r.name}${r.kind === 'pdf' ? ` · page ${p.page}` : ''} ---\n\n${p.text}`)
          .join('\n\n\n'),
      )
      .join('\n\n\n')
    downloadBlob(new Blob([body], { type: 'text/plain;charset=utf-8' }), `${base}-ocr.txt`)
  }

  return (
    <div>
      {/* working area — languages first, then the drop zone or the live run */}
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span className="text-sm font-medium">Languages</span>
          <span className="text-xs text-muted-foreground">More languages mean slower scans and bigger first-run downloads.</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {LANGS.map((l) => {
            const active = selected.includes(l.code)
            return (
              <button
                key={l.code}
                type="button"
                aria-pressed={active}
                disabled={phase === 'running'}
                onClick={() => toggleLang(l.code)}
                title={`Traineddata code: ${l.code}`}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-50',
                  active
                    ? 'border-transparent bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {active && <Check className="size-3.5" aria-hidden="true" />}
                {l.label}
              </button>
            )
          })}
        </div>

        <div className="mt-4">
          {phase !== 'running' ? (
            <DropZone
              onFiles={onFiles}
              accept={ACCEPT}
              title="Drop images or scanned PDFs to read their text"
              hint="PNG, JPG, WebP, BMP, TIFF and PDF — several at once, scanned one by one. A new drop starts a fresh run."
            />
          ) : (
            <div className="rounded-xl border bg-background p-4" role="status">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{current ?? 'Preparing the OCR engine…'}</p>
                    <p className="text-xs text-muted-foreground">
                      {progress !== null
                        ? `Reading text — ${Math.round(progress * 100)}% (reported by the engine)`
                        : (status ?? 'Working…')}
                    </p>
                  </div>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={cancelRun}>
                  <X className="size-4" aria-hidden="true" /> Cancel
                </Button>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                {progress !== null ? (
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.max(2, Math.round(progress * 100))}%` }}
                  />
                ) : (
                  <div className="h-full w-1/3 animate-pulse rounded-full bg-primary/50" />
                )}
              </div>
            </div>
          )}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          First run only: the OCR engine and language files (several MB per language) download once from a CDN and are
          then cached by the browser. The images themselves never leave the device.
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>

      {cancelled && (
        <p className="mt-3 text-sm text-muted-foreground">
          Run cancelled{results.length ? ' — files scanned before the stop are below.' : ' before anything was scanned.'}
        </p>
      )}

      {results.length > 0 && (
        <div className="mt-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <ScanText className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {phase === 'running'
                      ? `Scanned ${results.length} of ${queued} files…`
                      : `${results.length} file${results.length === 1 ? '' : 's'} scanned`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {totalWords.toLocaleString()} words · {totalChars.toLocaleString()} characters · {formatBytes(totalBytes)} read
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={phase === 'running' || totalChars === 0}
                  onClick={() => void copyText(allText, '__all__')}
                >
                  {copiedAll ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                  {copiedAll ? 'Copied' : 'Copy all'}
                </Button>
                <Button size="sm" disabled={phase === 'running' || totalChars === 0} onClick={downloadTxt}>
                  <FileDown className="size-4" aria-hidden="true" /> Download .txt
                </Button>
              </div>
            </div>
            {skippedNote && <p className="mt-3 text-xs text-muted-foreground">{skippedNote}</p>}
          </div>

          <div className="mt-4 space-y-3" data-testid="ocr-output">
            {results.map((r, i) => {
              const words = r.pages.reduce((s, p) => s + countWords(p.text), 0)
              const chars = r.pages.reduce((s, p) => s + p.text.length, 0)
              return (
                <article key={`${r.name}-${i}`} className="rounded-xl border bg-card">
                  <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{r.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.kind === 'pdf' ? `PDF · ${r.pages.length} page${r.pages.length === 1 ? '' : 's'}` : 'Image'} ·{' '}
                          {formatBytes(r.size)} · {words.toLocaleString()} words · {chars.toLocaleString()} characters
                        </p>
                      </div>
                    </div>
                    {r.pages.length > 0 && (
                      <Button size="sm" variant="ghost" onClick={() => void copyText(fileText(r), r.name)}>
                        {copiedKey === r.name ? (
                          <Check className="size-4 text-primary" aria-hidden="true" />
                        ) : (
                          <Copy className="size-4" aria-hidden="true" />
                        )}
                        Copy
                      </Button>
                    )}
                  </header>

                  {r.error && (
                    <p role="alert" className="m-4 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                      {r.error}
                    </p>
                  )}

                  {r.note && (
                    <p className="mx-4 mt-4 rounded-lg border px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                      {r.note}
                    </p>
                  )}

                  {r.pages.map((p) => (
                    <div key={p.page} className={r.kind === 'pdf' ? 'border-b last:border-b-0' : ''}>
                      {r.kind === 'pdf' && (
                        <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          page {p.page}
                        </p>
                      )}
                      {p.text ? (
                        <pre
                          className="max-h-96 overflow-y-auto whitespace-pre-wrap px-4 py-3 font-sans text-sm leading-relaxed text-muted-foreground"
                        >
                          {p.text}
                        </pre>
                      ) : (
                        <p className="px-4 py-3 text-sm italic text-muted-foreground">
                          No text found — the page may be blank, or the scan too faint, skewed, or low-contrast for the
                          selected languages.
                        </p>
                      )}
                      {p.text && p.confidence !== null && p.confidence < 60 && (
                        <p className="px-4 pb-3 text-xs text-muted-foreground">
                          Recognition confidence was low ({p.confidence}%) — sharper, straighter, higher-contrast scans
                          read much better.
                        </p>
                      )}
                    </div>
                  ))}
                </article>
              )
            })}
          </div>
        </div>
      )}

      <PrivacyStrip detail="OCR runs entirely in this browser — the engine file downloads once from a CDN, your images and scans never leave your device." />
    </div>
  )
}
