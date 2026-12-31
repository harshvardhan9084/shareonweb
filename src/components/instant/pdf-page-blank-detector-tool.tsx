'use client'

// Blank Page Catcher — finds blank or nearly-blank pages in a PDF by
// measuring dark-pixel coverage on a low-res canvas. 100% on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useFilePick, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { threshold: 1, mode: 'flagged' }

interface PageResult {
  index: number
  coverage: number
  thumb: string
}

export function PdfPageBlankDetectorTool() {
  const [file, setFile] = useState<File | null>(null)
  const [results, setResults] = useState<PageResult[]>([])
  const [flagCount, setFlagCount] = useState(0)
  const [analyzing, setAnalyzing] = useState(false)
  const [settings, set] = useToolSettings('pdf-page-blank-detector', DEFAULTS)
  const pdfBytesRef = useRef<ArrayBuffer | null>(null)

  const handleFiles = useCallback(async (files: File[]) => {
    const f = files[0]
    if (!f) return
    if (!f.type.includes('pdf') && !f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    setFile(f)
    setResults([])
    setFlagCount(0)
    pdfBytesRef.current = null
    setAnalyzing(true)
    try {
      const buf = await f.arrayBuffer()
      pdfBytesRef.current = buf
      const pdfjs = await import('pdfjs-dist')
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs')
      pdfjs.GlobalWorkerOptions.workerSrc = worker
      const doc = await pdfjs.getDocument({ data: buf }).promise
      const out: PageResult[] = []
      let flags = 0
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const viewport = page.getViewport({ scale: 0.4 })
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.floor(viewport.width))
        canvas.height = Math.max(1, Math.floor(viewport.height))
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) continue
        await page.render({ canvasContext: ctx, viewport }).promise
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
        let dark = 0
        const total = canvas.width * canvas.height
        for (let p = 0; p < data.length; p += 4) {
          const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]
          if (lum < 128) dark++
        }
        const coverage = total > 0 ? (dark / total) * 100 : 0
        out.push({ index: i, coverage, thumb: canvas.toDataURL('image/png') })
        if (coverage < settings.threshold) flags++
      }
      setResults(out)
      setFlagCount(flags)
      toast.success(`Analyzed ${out.length} pages. ${flags} flagged.`)
    } catch {
      toast.error('Could not read this PDF. It may be corrupted or password-protected.')
    } finally {
      setAnalyzing(false)
    }
  }, [settings.threshold])

  const { pick, input } = useFilePick('application/pdf', false, false, handleFiles)

  const flagged = results.filter((r) => r.coverage < settings.threshold)

  const downloadReport = useCallback(() => {
    if (!results.length) return
    const header = 'Page,Coverage %,Flagged\n'
    const rows = results
      .map((r) => `${r.index},${r.coverage.toFixed(2)},${r.coverage < settings.threshold ? 'yes' : 'no'}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, `blank-pages-${file?.name.replace(/\.pdf$/i, '') || 'report'}.csv`)
    toast.success('Report downloaded.')
  }, [results, settings.threshold, file])

  const downloadPdf = useCallback(async () => {
    if (!flagged.length || !pdfBytesRef.current) {
      toast.error('No flagged pages to export.')
      return
    }
    try {
      const { PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(pdfBytesRef.current)
      const dst = await PDFDocument.create()
      const pages = await dst.copyPages(src, flagged.map((r) => r.index - 1))
      pages.forEach((p) => dst.addPage(p))
      const bytes = await dst.save()
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `blank-pages-${file?.name.replace(/\.pdf$/i, '') || 'report'}.pdf`)
      toast.success('Flagged pages exported.')
    } catch {
      toast.error('Could not export the PDF.')
    }
  }, [flagged, file])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All PDF processing happens on this device. Your file never leaves this tab." />
      <div className="space-y-2">
        <Label>Threshold (dark pixel %)</Label>
        <div className="flex items-center gap-4">
          <Slider
            className="min-h-11"
            value={[settings.threshold]}
            min={0}
            max={10}
            step={0.1}
            onValueChange={(v) => set({ threshold: v[0] })}
          />
          <span className="w-14 text-right text-sm tabular-nums">{settings.threshold.toFixed(1)}%</span>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="mode-select">Export mode</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="mode-select" className="min-h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="flagged">Flagged pages only</SelectItem>
            <SelectItem value="all">All pages</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>PDF file</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" className="min-h-11 flex-1" onClick={pick}>
            {file ? file.name : 'Choose a PDF'}
          </Button>
          {file && <span className="self-center text-sm text-muted-foreground">{formatBytes(file.size)}</span>}
        </div>
        {input}
      </div>
      {analyzing && <p className="text-sm text-muted-foreground">Analyzing pages…</p>}
      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">
              {flagCount} of {results.length} pages flagged
            </span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadReport}>
              Download CSV
            </Button>
            <Button size="sm" className="min-h-11" onClick={downloadPdf} disabled={!flagCount}>
              Download PDF
            </Button>
          </div>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Page</TableHead>
                  <TableHead>Coverage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Preview</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(settings.mode === 'flagged' ? flagged : results).map((r) => (
                  <TableRow key={r.index}>
                    <TableCell className="font-medium">{r.index}</TableCell>
                    <TableCell className="tabular-nums">{r.coverage.toFixed(2)}%</TableCell>
                    <TableCell>
                      <span className={r.coverage < settings.threshold ? 'text-destructive' : 'text-muted-foreground'}>
                        {r.coverage < settings.threshold ? 'Blank' : 'OK'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <img src={r.thumb} alt={`Page ${r.index} preview`} className="h-12 w-auto rounded border" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
