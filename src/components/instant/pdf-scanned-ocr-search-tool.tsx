'use client'

// PDF OCR Find — search scanned PDFs for text using on-device OCR.
// Renders pages to canvas, runs tesseract.js in the browser, and highlights matches.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { query: '' }

export function PdfScannedOcrSearchTool() {
  const [settings, set] = useToolSettings('pdf-scanned-ocr-search', DEFAULTS)
  const [pages, setPages] = useState<{ num: number; text: string; matches: { word: string; x: number; y: number; w: number; h: number }[] }[]>([])
  const [busy, setBusy] = useState(false)
  const [fileName, setFileName] = useState('')
  const [query, setQuery] = useState(settings.query)
  const fileRef = useRef<HTMLInputElement>(null)

  const runOcr = useCallback(async (file: File) => {
    if (!file) return
    setBusy(true)
    setPages([])
    setFileName(file.name)
    try {
      const buf = await file.arrayBuffer()
      const pdf = await (window as any).pdfjsLib.getDocument({ data: buf }).promise
      const worker = await (window as any).Tesseract.createWorker('eng')
      const results: typeof pages = []
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport }).promise
        const { data } = await worker.recognize(canvas)
        const text = data.text
        const matches: typeof results[0]['matches'] = []
        if (query.trim()) {
          const words = query.trim().toLowerCase().split(/\s+/)
          data.words.forEach((w: any) => {
            const lower = w.text.toLowerCase()
            if (words.some((word) => lower.includes(word))) {
              matches.push({ word: w.text, x: w.bbox.x0 / 2, y: w.bbox.y0 / 2, w: (w.bbox.x1 - w.bbox.x0) / 2, h: (w.bbox.y1 - w.bbox.y0) / 2 })
            }
          })
        }
        results.push({ num: i, text, matches })
      }
      await worker.terminate()
      setPages(results)
      const total = results.reduce((acc, p) => acc + p.matches.length, 0)
      toast.success(`OCR complete — ${total} match${total === 1 ? '' : 'es'} found`)
    } catch {
      toast.error('Could not read this PDF. Make sure it is a valid scanned PDF.')
    } finally {
      setBusy(false)
    }
  }, [query])

  const handleFile = useCallback((files: File[]) => {
    if (files[0]) void runOcr(files[0])
  }, [runOcr])

  const resultBlobs = useCallback(() => {
    return pages.map((p) => ({
      name: `page-${p.num}.json`,
      blob: new Blob([JSON.stringify({ page: p.num, text: p.text, matches: p.matches }, null, 2)], { type: 'application/json' }),
    }))
  }, [pages])

  const copyAll = useCallback(async () => {
    const all = pages.map((p) => `--- Page ${p.num} ---\n${p.text}`).join('\n\n')
    await copyWithFeedback(all)
  }, [pages])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="OCR runs in this tab with tesseract.js. Your PDF never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="pdf-file">Scanned PDF</Label>
        <Input
          id="pdf-file"
          type="file"
          accept="application/pdf"
          ref={fileRef}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void runOcr(f)
          }}
          className="min-h-11"
        />
        <p className="text-sm text-muted-foreground">{busy ? 'Running OCR on this device…' : fileName ? `Loaded: ${fileName}` : 'Choose a scanned PDF to begin.'}</p>
      </div>
      <Separator />
      <div className="space-y-2">
        <Label htmlFor="query-input">Search query</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="query-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              set({ query: e.target.value })
            }}
            placeholder="e.g. invoice number"
            className="min-h-11 flex-1"
          />
          <Button onClick={() => handleFile(fileRef.current?.files ? Array.from(fileRef.current.files) : [])} disabled={busy || !fileName} className="min-h-11">
            Re-run OCR
          </Button>
        </div>
      </div>
      {pages.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{pages.length} pages</Badge>
            <Badge variant="secondary">{pages.reduce((a, p) => a + p.matches.length, 0)} matches</Badge>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyAll}>Copy all text</Button>
              <DownloadAllButton files={resultBlobs()} archiveName="ocr-search-results.zip" />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {pages.map((p) => (
              <div key={p.num} className="rounded-lg border bg-background p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium">Page {p.num}</span>
                  <Badge variant="outline">{p.matches.length} matches</Badge>
                </div>
                <div className="max-h-64 overflow-auto rounded-md border p-2">
                  {p.matches.length > 0 ? (
                    <pre className="whitespace-pre-wrap text-xs leading-relaxed">
                      {p.text.split(/\s+/).map((word, i) => {
                        const lower = word.toLowerCase()
                        const hit = query.trim().toLowerCase().split(/\s+/).some((q) => lower.includes(q))
                        return hit ? (
                          <mark key={i} className="rounded bg-yellow-200 px-0.5 text-black">{word} </mark>
                        ) : (
                          <span key={i}>{word} </span>
                        )
                      })}
                    </pre>
                  ) : (
                    <p className="text-sm text-muted-foreground">No matches on this page.</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
