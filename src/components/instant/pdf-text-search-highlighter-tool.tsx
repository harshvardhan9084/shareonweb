'use client'

// PDF Text Searcher — search a PDF for a phrase, see matching snippets,
// and click to jump to a highlighted preview. All text extraction and
// rendering happens on-device via the browser's PDF.js build.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { phrase: '' }

export function PdfTextSearchHighlighterTool() {
  const [settings, set] = useToolSettings('pdf-text-search-highlighter', DEFAULTS)
  const [fileName, setFileName] = useState('')
  const [matches, setMatches] = useState<{ page: number; line: string; index: number }[]>([])
  const [total, setTotal] = useState(0)
  const pdfDataRef = useRef<ArrayBuffer | null>(null)
  const pageNumRef = useRef<number | null>(null)
  const matchIndexRef = useRef<number | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')

  const processPdf = useCallback(async (file: File) => {
    try {
      const buf = await file.arrayBuffer()
      pdfDataRef.current = buf
      setFileName(file.name)
      const pdfjsLib = await import('pdfjs-dist')
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
      const pdf = await pdfjsLib.getDocument({ data: buf }).promise
      const allText: { page: number; text: string }[] = []
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const content = await page.getTextContent()
        const text = content.items
          .map((item) => {
            if ('str' in item) {
              return (item as { str: string }).str
            }
            return ''
          })
          .join(' ')
        allText.push({ page: i, text })
      }
      const phrase = settings.phrase.trim().toLowerCase()
      if (!phrase) {
        setMatches([])
        setTotal(0)
        return
      }
      const found: { page: number; line: string; index: number }[] = []
      let count = 0
      let idx = 0
      for (const { page, text } of allText) {
        const lower = text.toLowerCase()
        let pos = lower.indexOf(phrase)
        while (pos !== -1) {
          count++
          const start = Math.max(0, pos - 40)
          const end = Math.min(text.length, pos + phrase.length + 40)
          const line = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '')
          found.push({ page, line, index: idx++ })
          pos = lower.indexOf(phrase, pos + 1)
        }
      }
      setMatches(found)
      setTotal(count)
      if (count === 0) {
        toast.info('No matches found for that phrase.')
      }
    } catch {
      toast.error('Could not read that PDF file.')
    }
  }, [settings.phrase])

  const { pick, input } = useFilePick('application/pdf', false, false, (files) => {
    if (files[0]) processPdf(files[0])
  })

  const runSearch = useCallback(() => {
    if (!settings.phrase.trim()) {
      toast.error('Type a phrase to search for.')
      return
    }
    if (!pdfDataRef.current) {
      toast.error('Pick a PDF file first.')
      return
    }
    // Re-run with current file
    const file = new File([pdfDataRef.current], fileName, { type: 'application/pdf' })
    processPdf(file)
  }, [settings.phrase, fileName, processPdf])

  const jumpToMatch = useCallback(async (pageNum: number, matchIndex: number) => {
    pageNumRef.current = pageNum
    matchIndexRef.current = matchIndex
    if (!pdfDataRef.current) return
    try {
      const pdfjsLib = await import('pdfjs-dist')
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
      const pdf = await pdfjsLib.getDocument({ data: pdfDataRef.current }).promise
      const page = await pdf.getPage(pageNum)
      const viewport = page.getViewport({ scale: 1.5 })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      await page.render({ canvasContext: ctx, viewport }).promise
      const url = canvas.toDataURL('image/png')
      setPreviewUrl(url)
    } catch {
      toast.error('Could not render that page.')
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All text extraction and rendering happens on this device — your PDF never leaves your browser." />
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <div className="space-y-2">
          <Label htmlFor="pdf-phrase">Search phrase</Label>
          <Input
            id="pdf-phrase"
            value={settings.phrase}
            onChange={(e) => set({ phrase: e.target.value })}
            placeholder="e.g. invoice total"
            className="min-h-11"
          />
        </div>
        <div className="flex items-end gap-2">
          <Button onClick={runSearch} className="min-h-11">Search</Button>
          <Button variant="outline" onClick={pick} className="min-h-11">Pick PDF</Button>
        </div>
      </div>
      {input}
      {fileName && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">{fileName}</Badge>
          {total > 0 && <Badge>{total} match{total === 1 ? '' : 'es'}</Badge>}
        </div>
      )}
      {matches.length > 0 && (
        <ScrollArea className="h-64 rounded-md border">
          <div className="space-y-2 p-3">
            {matches.map((m) => (
              <button
                key={m.index}
                onClick={() => jumpToMatch(m.page, m.index)}
                className="block w-full rounded-md border p-3 text-left text-sm hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring min-h-11"
              >
                <span className="font-medium text-muted-foreground">Page {m.page}</span>
                <span className="mt-1 block break-words">{m.line}</span>
              </button>
            ))}
          </div>
        </ScrollArea>
      )}
      {previewUrl && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Preview</Label>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(matches[matchIndexRef.current ?? 0]?.line ?? '')}
            >
              Copy snippet
            </Button>
          </div>
          <img src={previewUrl} alt={`Page ${pageNumRef.current} preview`} className="max-w-full rounded-md border" />
        </div>
      )}
    </div>
  )
}