'use client'

// Booklet Fold Check — preview PDF page order and fold lines for booklet printing.
// Everything happens on-device: PDF parsing via pdf-lib, canvas drawing, and CSV/PNG export.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { useFilePick, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { sheetSize: 'A4', pagesPerSheet: 2, bindingEdge: 'left' }

const SHEET_DIMS: Record<string, { w: number; h: number }> = {
  A4: { w: 210, h: 297 },
  Letter: { w: 216, h: 279 },
  Legal: { w: 216, h: 356 },
}

const SHEET_OPTIONS = ['A4', 'Letter', 'Legal']
const PER_SHEET_OPTIONS = ['2', '4']

export function PdfBookletFoldCheckTool() {
  const [fileName, setFileName] = useState('')
  const [pageCount, setPageCount] = useState(0)
  const [sheets, setSheets] = useState<{ front: (number | null)[]; back: (number | null)[] }[]>([])
  const [settings, set] = useToolSettings('pdf-booklet-fold-check', DEFAULTS)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const pdf = await PDFDocument.load(reader.result as ArrayBuffer)
        const count = pdf.getPageCount()
        if (count === 0) {
          toast.error('This PDF has no pages.')
          return
        }
        setFileName(file.name)
        setPageCount(count)
        const perSheet = settings.pagesPerSheet * 2
        const total = Math.ceil(count / perSheet) * perSheet
        const arr = Array.from({ length: total }, (_, i) => (i < count ? i + 1 : null))
        const newSheets: { front: (number | null)[]; back: (number | null)[] }[] = []
        for (let s = 0; s < arr.length; s += perSheet) {
          const group = arr.slice(s, s + perSheet)
          let front: (number | null)[]
          let back: (number | null)[]
          if (settings.pagesPerSheet === 2) {
            front = [group[3], group[0]]
            back = [group[1], group[2]]
          } else {
            front = [group[7], group[0], group[5], group[2]]
            back = [group[3], group[4], group[1], group[6]]
          }
          newSheets.push({ front, back })
        }
        setSheets(newSheets)
        toast.success(`Loaded ${count} page${count === 1 ? '' : 's'}.`)
      } catch {
        setSheets([])
        setFileName('')
        setPageCount(0)
        toast.error('Could not read that PDF file.')
      }
    }
    reader.readAsArrayBuffer(file)
  }, [settings.pagesPerSheet])

  const { pick, input } = useFilePick('application/pdf', false, false, onFiles)

  const drawPreview = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas || sheets.length === 0) return
    const dims = SHEET_DIMS[settings.sheetSize] ?? SHEET_DIMS.A4
    const scale = 0.6
    const cw = dims.w * scale
    const ch = dims.h * scale
    const cols = 2
    const rows = Math.ceil(sheets.length / cols)
    canvas.width = Math.max(1, cols * cw + (cols + 1) * 10)
    canvas.height = Math.max(1, rows * ch + (rows + 1) * 10)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 1
    sheets.forEach((sheet, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = 10 + col * (cw + 10)
      const y = 10 + row * (ch + 10)
      ctx.fillRect(x, y, cw, ch)
      ctx.strokeRect(x, y, cw, ch)
      const faces = settings.bindingEdge === 'left' ? [sheet.front, sheet.back] : [sheet.back, sheet.front]
      const faceLabels = settings.bindingEdge === 'left' ? ['Front', 'Back'] : ['Back', 'Front']
      faces.forEach((face, fi) => {
        const fy = y + fi * (ch / 2)
        ctx.fillStyle = '#f1f5f9'
        ctx.fillRect(x + 2, fy + 2, cw - 4, ch / 2 - 4)
        ctx.strokeStyle = '#cbd5e1'
        ctx.strokeRect(x + 2, fy + 2, cw - 4, ch / 2 - 4)
        ctx.fillStyle = '#0f172a'
        ctx.font = '11px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(faceLabels[fi], x + cw / 2, fy + 16)
        const perFace = settings.pagesPerSheet
        const cellW = (cw - 4) / perFace
        const cellH = (ch / 2 - 26) / Math.ceil(perFace / 2)
        face.forEach((page, pi) => {
          const px = x + 2 + (pi % perFace) * cellW
          const py = fy + 22 + Math.floor(pi / perFace) * cellH
          ctx.fillStyle = page ? '#334155' : '#cbd5e1'
          ctx.font = '10px monospace'
          ctx.fillText(page ? String(page) : 'blank', px + cellW / 2, py + 12)
        })
      })
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 2
      ctx.setLineDash([4, 4])
      if (settings.bindingEdge === 'left') {
        ctx.beginPath()
        ctx.moveTo(x + cw / 2, y + 2)
        ctx.lineTo(x + cw / 2, y + ch - 2)
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.moveTo(x + 2, y + ch / 2)
        ctx.lineTo(x + cw - 2, y + ch / 2)
        ctx.stroke()
      }
      ctx.setLineDash([])
    })
  }, [sheets, settings.sheetSize, settings.bindingEdge, settings.pagesPerSheet])

  const exportPng = useCallback(() => {
    const canvas = document.getElementById('booklet-preview') as HTMLCanvasElement | null
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        const base = safeFilename(fileName.replace(/\.pdf$/i, '') || 'booklet', 'booklet')
        downloadBlob(blob, base + '-preview.png')
      }
    })
  }, [fileName])

  const exportCsv = useCallback(() => {
    if (sheets.length === 0) return
    const lines = ['Sheet,Face,Position,Page']
    sheets.forEach((sheet, si) => {
      const faces = settings.bindingEdge === 'left' ? [sheet.front, sheet.back] : [sheet.back, sheet.front]
      const labels = settings.bindingEdge === 'left' ? ['Front', 'Back'] : ['Back', 'Front']
      faces.forEach((face, fi) => {
        face.forEach((page, pi) => {
          lines.push(`${si + 1},${labels[fi]},${pi + 1},${page ?? 'blank'}`)
        })
      })
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const base = safeFilename(fileName.replace(/\.pdf$/i, '') || 'booklet', 'booklet')
    downloadBlob(blob, base + '-order.csv')
  }, [sheets, settings.bindingEdge, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read locally with pdf-lib and never leaves this device." />
      {input}
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
        {fileName ? 'Choose another PDF' : 'Upload PDF'}
      </Button>
      {fileName && <p className="text-sm text-muted-foreground">{fileName} — {pageCount} pages</p>}
      {pageCount > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="sheet-size">Sheet size</Label>
            <Select value={settings.sheetSize} onValueChange={(v) => set({ sheetSize: v })}>
              <SelectTrigger id="sheet-size" className="min-h-11">
                <span>{settings.sheetSize}</span>
              </SelectTrigger>
              {SHEET_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pages-per-sheet">Pages per sheet</Label>
            <Select value={String(settings.pagesPerSheet)} onValueChange={(v) => set({ pagesPerSheet: Number(v) })}>
              <SelectTrigger id="pages-per-sheet" className="min-h-11">
                <span>{settings.pagesPerSheet}</span>
              </SelectTrigger>
              {PER_SHEET_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="binding-edge">Binding edge</Label>
            <Select value={settings.bindingEdge} onValueChange={(v) => set({ bindingEdge: v })}>
              <SelectTrigger id="binding-edge" className="min-h-11">
                <span>{settings.bindingEdge === 'left' ? 'Left' : 'Top'}</span>
              </SelectTrigger>
              <option value="left">Left</option>
              <option value="top">Top</option>
            </Select>
          </div>
        </div>
      )}
      {sheets.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportPng} className="min-h-11">Download PNG</Button>
            <Button onClick={exportCsv} variant="outline" className="min-h-11">Download CSV</Button>
          </div>
          <canvas id="booklet-preview" ref={drawPreview} className="w-full h-auto rounded-md border border-border" />
          {pageCount % 4 !== 0 && (
            <p className="text-sm text-muted-foreground">
              Note: {pageCount} pages is not a multiple of 4 — the last sheet includes a blank page.
            </p>
          )}
        </>
      )}
    </div>
  )
}