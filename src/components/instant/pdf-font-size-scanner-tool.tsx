'use client'

// PDF Font Size Scanner — renders each PDF page to a canvas, clusters text pixel
// rows to estimate the dominant font size and line count per page. Everything
// happens on-device with the Canvas API; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useFilePick, PrivacyStrip, downloadBlob, formatBytes, copyWithFeedback, DropZone } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { FileText, Download, Copy } from 'lucide-react'
import * as pdfjsLib from 'pdfjs-dist'

const DEFAULTS = { minSize: 6 }

export function PdfFontSizeScannerTool() {
  const [settings, set] = useToolSettings('pdf-font-size-scanner', DEFAULTS)
  const [rows, setRows] = useState<{ page: number; size: number; lines: number }[]>([])
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [warning, setWarning] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<File | null>(null)

  const { pick, input } = useFilePick('application/pdf', false, false, (files) => {
    const file = files[0]
    if (!file) return
    fileRef.current = file
    setFileName(file.name)
    setFileSize(file.size)
    setRows([])
    setWarning('')
    void scanPdf(file)
  })

  const scanPdf = useCallback(async (file: File) => {
    setBusy(true)
    setWarning('')
    try {
      const buf = await file.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({ data: buf }).promise
      const out: { page: number; size: number; lines: number }[] = []
      let imageOnlyCount = 0

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) continue
        await page.render({ canvasContext: ctx, viewport }).promise

        const { width, height } = canvas
        const imageData = ctx.getImageData(0, 0, width, height)
        const data = imageData.data
        const rowDark = new Uint8Array(height)
        for (let y = 0; y < height; y++) {
          let dark = 0
          for (let x = 0; x < width; x += 4) {
            const idx = (y * width + x) * 4
            const r = data[idx], g = data[idx + 1], b = data[idx + 2]
            if (r + g + b < 300) dark++
          }
          rowDark[y] = dark > width * 0.01 ? 1 : 0
        }

        const lines: { start: number; end: number }[] = []
        let inLine = false, start = 0
        for (let y = 0; y < height; y++) {
          if (rowDark[y] && !inLine) { inLine = true; start = y }
          if (!rowDark[y] && inLine) { inLine = false; lines.push({ start, end: y - 1 }) }
        }
        if (inLine) lines.push({ start, end: height - 1 })

        if (lines.length === 0) {
          imageOnlyCount++
          out.push({ page: i, size: 0, lines: 0 })
          continue
        }

        const heights = lines.map(l => l.end - l.start + 1).sort((a, b) => a - b)
        const median = heights[Math.floor(heights.length / 2)]
        // Height at scale=2 relative to 72dpi: px / 2 * 72 / 96 ≈ px * 0.375
        const approxPt = Math.round(median * 0.375 * 10) / 10
        out.push({ page: i, size: Math.max(approxPt, settings.minSize), lines: lines.length })
      }

      setRows(out)
      if (imageOnlyCount > 0) setWarning(`${imageOnlyCount} page(s) had no detectable text — likely image-only content.`)
    } catch {
      toast.error('Could not read this PDF. Try another file.')
    } finally {
      setBusy(false)
    }
  }, [settings.minSize])

  const exportCsv = useCallback(() => {
    if (rows.length === 0) { toast.error('Nothing to export yet.'); return }
    const header = 'Page,Dominant Font Size (pt),Text Lines\n'
    const body = rows.map(r => `${r.page},${r.size},${r.lines}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, fileName ? fileName.replace(/\.pdf$/i, '') + '-font-sizes.csv' : 'font-sizes.csv')
  }, [rows, fileName])

  const copyCsv = useCallback(() => {
    if (rows.length === 0) { toast.error('Nothing to copy yet.'); return }
    const header = 'Page,Dominant Font Size (pt),Text Lines\n'
    const body = rows.map(r => `${r.page},${r.size},${r.lines}`).join('\n')
    void copyWithFeedback(header + body)
  }, [rows])

  const clearAll = useCallback(() => {
    setRows([]); setFileName(''); setFileSize(0); setWarning(''); fileRef.current = null
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read only in this tab via the Canvas API — nothing is uploaded." />
      {input}
      {!fileName && !busy && (
        <DropZone
          onFiles={(files) => { const f = files[0]; if (f) { fileRef.current = f; setFileName(f.name); setFileSize(f.size); setRows([]); setWarning(''); void scanPdf(f) } }}
          title="Drop a PDF here or click to browse"
          hint="Scanned on this device — no upload."
          accept="application/pdf"
          multiple={false}
        />
      )}
      {fileName && (
        <div className="rounded-lg border p-3 flex items-center gap-3">
          <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{fileName}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(fileSize)}</p>
          </div>
          <TwoStepClear
            question="Clear this PDF?"
            onErase={clearAll}
            trigger={<Button variant="outline" size="sm">Clear</Button>}
          />
        </div>
      )}
      {busy && <p className="text-sm text-muted-foreground">Scanning pages…</p>}
      {warning && <p className="text-sm text-amber-600">{warning}</p>}
      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={exportCsv}><Download className="mr-2 h-4 w-4" />Export CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={copyCsv}><Copy className="mr-2 h-4 w-4" />Copy CSV</Button>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Page</TableHead>
                  <TableHead>Dominant Size (pt)</TableHead>
                  <TableHead>Text Lines</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(r => (
                  <TableRow key={r.page}>
                    <TableCell>{r.page}</TableCell>
                    <TableCell>{r.size}</TableCell>
                    <TableCell>{r.lines}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="space-y-2">
            <Label htmlFor="minSize">Minimum size floor (pt)</Label>
            <input
              id="minSize"
              type="number"
              min={1}
              max={72}
              value={settings.minSize}
              onChange={(e) => set({ minSize: Number(e.target.value) || 6 })}
              className="block w-full rounded-md border bg-background px-3 py-2 text-sm min-h-11"
            />
          </div>
        </>
      )}
    </div>
  )
}