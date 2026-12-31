'use client'

// Shelf Label Organizer — turn shelf names, aisle numbers, bin codes, or
// categories into a printable grid of labels on A4 or letter paper. All
// rendering happens on this device with the Canvas and PDF APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const DEFAULTS = { paper: 'a4', columns: 3, borders: true, perforation: false }

interface LabelEntry { text: string, count: string }

function parseLabels(raw: string): LabelEntry[] {
  return raw.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const idx = line.lastIndexOf(',')
    if (idx > 0) {
      const possible = line.slice(idx + 1).trim()
      if (/^\d+$/.test(possible)) return { text: line.slice(0, idx).trim(), count: possible }
    }
    return { text: line, count: '' }
  })
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let result = text
  while (ctx.measureText(result + '…').width > maxWidth && result.length > 1) {
    result = result.slice(0, -1)
  }
  return result + '…'
}

function drawLabel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, entry: LabelEntry, borders: boolean, perforation: boolean) {
  ctx.save()
  if (borders) {
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
  }
  if (perforation) {
    ctx.strokeStyle = '#999'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 3])
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
    ctx.setLineDash([])
  }
  ctx.fillStyle = '#000'
  ctx.font = 'bold 16px Arial'
  const maxWidth = w - 16
  ctx.fillText(truncateText(ctx, entry.text, maxWidth), x + 8, y + h / 2 + 5, maxWidth)
  if (entry.count) {
    ctx.font = '12px Arial'
    const countStr = '×' + entry.count
    ctx.fillText(countStr, x + w - 8 - ctx.measureText(countStr).width, y + h - 8)
  }
  ctx.restore()
}

export function LabelShelfOrganizerTool() {
  const [raw, setRaw] = useState('Aisle 1,15\nAisle 2,12\nBin B3\nCategory: Canned\nShelf Top,8')
  const [settings, set] = useToolSettings('label-shelf-organizer', DEFAULTS)
  const labels = useMemo(() => parseLabels(raw), [raw])

  const paper = useMemo(() => (settings.paper === 'letter' ? { w: 816, h: 1056 } : { w: 595, h: 842 }), [settings.paper])
  const cols = Math.min(6, Math.max(1, settings.columns))
  const margin = 40
  const gap = 12
  const availW = paper.w - margin * 2
  const availH = paper.h - margin * 2
  const labelW = (availW - gap * (cols - 1)) / cols
  const rows = Math.max(1, Math.ceil(labels.length / cols))
  const labelH = Math.min(120, Math.max(40, (availH - gap * (rows - 1)) / rows))

  const generateCanvas = useCallback((scale = 2) => {
    const canvas = document.createElement('canvas')
    canvas.width = paper.w * scale
    canvas.height = paper.h * scale
    const ctx = canvas.getContext('2d')!
    ctx.scale(scale, scale)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, paper.w, paper.h)
    labels.forEach((entry, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = margin + col * (labelW + gap)
      const y = margin + row * (labelH + gap)
      drawLabel(ctx, x, y, labelW, labelH, entry, settings.borders, settings.perforation)
    })
    return canvas
  }, [labels, paper, cols, labelW, labelH, margin, gap, settings.borders, settings.perforation])

  const downloadPng = useCallback(() => {
    if (!labels.length) { toast.error('Add at least one label first.'); return }
    const canvas = generateCanvas(2)
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'shelf-labels.png')
    })
  }, [labels, generateCanvas])

  const downloadPdf = useCallback(async () => {
    if (!labels.length) { toast.error('Add at least one label first.'); return }
    const doc = await PDFDocument.create()
    const page = doc.addPage([paper.w, paper.h])
    const font = await doc.embedFont(StandardFonts.HelveticaBold)
    const smallFont = await doc.embedFont(StandardFonts.Helvetica)
    labels.forEach((entry, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = margin + col * (labelW + gap)
      const y = paper.h - margin - row * (labelH + gap) - labelH
      if (settings.borders) page.drawRectangle({ x, y, width: labelW, height: labelH, borderColor: rgb(0, 0, 0), borderWidth: 1 })
      if (settings.perforation) {
        page.drawRectangle({ x, y, width: labelW, height: labelH, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5, borderDashArray: [3, 3] })
      }
      let text = entry.text
      const maxWidth = labelW - 16
      while (font.widthOfTextAtSize(text + '…', 12) > maxWidth && text.length > 1) text = text.slice(0, -1)
      text += '…'
      page.drawText(text, { x: x + 8, y: y + labelH / 2 - 6, size: 12, font, maxWidth })
      if (entry.count) {
        const countStr = '×' + entry.count
        page.drawText(countStr, { x: x + labelW - 8 - smallFont.widthOfTextAtSize(countStr, 9), y: y + 6, size: 9, font: smallFont })
      }
    })
    const bytes = await doc.save()
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'shelf-labels.pdf')
  }, [labels, paper, cols, labelW, labelH, margin, gap, settings.borders, settings.perforation])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All labels are drawn on this device with Canvas and PDF APIs. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="labels">Labels (one per line — optional count after a comma)</Label>
        <Textarea id="labels" value={raw} onChange={(e) => setRaw(e.target.value)} rows={6} className="min-h-11 font-mono text-sm" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="paper">Paper</Label>
          <Select value={settings.paper} onValueChange={(v) => set({ paper: v })}>
            <SelectTrigger id="paper" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="a4">A4</SelectItem>
              <SelectItem value="letter">Letter</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="columns">Columns</Label>
          <Select value={String(settings.columns)} onValueChange={(v) => set({ columns: Number(v) })}>
            <SelectTrigger id="columns" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1,2,3,4,5,6].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="borders" checked={settings.borders} onCheckedChange={(v) => set({ borders: v })} />
          <Label htmlFor="borders">Borders</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="perforation" checked={settings.perforation} onCheckedChange={(v) => set({ perforation: v })} />
          <Label htmlFor="perforation">Perforation</Label>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={downloadPng} className="min-h-11 flex-1">Download PNG</Button>
        <Button onClick={downloadPdf} variant="outline" className="min-h-11 flex-1">Download PDF</Button>
      </div>
      <div className="rounded-md border bg-background p-3">
        <p className="mb-2 text-sm text-muted-foreground">Preview — {labels.length} label{labels.length === 1 ? '' : 's'} on {settings.paper.toUpperCase()}</p>
        <div className="max-h-96 overflow-auto rounded border">
          <canvas ref={(node) => { if (node) { const c = generateCanvas(1); node.width = c.width; node.height = c.height; const ctx = node.getContext('2d'); if (ctx) ctx.drawImage(c, 0, 0) } }} className="w-full" />
        </div>
      </div>
    </div>
  )
}
