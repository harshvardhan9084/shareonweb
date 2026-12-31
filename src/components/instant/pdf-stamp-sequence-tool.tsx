'use client'

// Sequence Stamp — stamps running page numbers or custom sequences onto a PDF.
// All processing happens on-device via pdf-lib; files never leave this tab.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const DEFAULTS = {
  prefix: '',
  suffix: '',
  start: 1,
  step: 1,
  font: 'Helvetica',
  size: 12,
  position: 'bottom',
  align: 'center',
}

const FONT_OPTIONS = [
  { value: 'Helvetica', label: 'Helvetica' },
  { value: 'Helvetica-Bold', label: 'Helvetica Bold' },
  { value: 'Times-Roman', label: 'Times Roman' },
  { value: 'Times-Bold', label: 'Times Bold' },
  { value: 'Courier', label: 'Courier' },
  { value: 'Courier-Bold', label: 'Courier Bold' },
]

const POSITION_OPTIONS = [
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
]

const ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
]

export function PdfStampSequenceTool() {
  const [settings, set] = useToolSettings('pdf-stamp-sequence', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [stampedBlob, setStampedBlob] = useState<Blob | null>(null)
  const pdfDocRef = useRef<PDFDocument | null>(null)

  const { pick, input } = useFilePick('application/pdf', false, false, async (files) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    try {
      const bytes = await f.arrayBuffer()
      const doc = await PDFDocument.load(bytes)
      pdfDocRef.current = doc
      const pageCount = doc.getPageCount()
      const previewCount = Math.min(3, pageCount)
      const out = await PDFDocument.create()
      for (let i = 0; i < previewCount; i++) {
        const [copied] = await out.copyPages(doc, [i])
        out.addPage(copied)
      }
      const outBytes = await out.save()
      const blob = new Blob([outBytes as BlobPart], { type: 'application/pdf' })
      setPreviewUrl(URL.createObjectURL(blob))
      toast.success(`Loaded ${pageCount} page${pageCount === 1 ? '' : 's'}`)
    } catch {
      toast.error('Could not read that PDF file.')
    }
  })

  const stampPdf = useCallback(async (doc: PDFDocument, start: number, step: number): Promise<PDFDocument> => {
    const pages = doc.getPages()
    const font = await doc.embedFont(settings.font as StandardFonts)
    const fontSize = settings.size
    const margin = 24
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      const { width, height } = page.getSize()
      const num = start + i * step
      const text = `${settings.prefix}${num}${settings.suffix}`
      const textWidth = font.widthOfTextAtSize(text, fontSize)
      let x = width / 2 - textWidth / 2
      if (settings.align === 'left') x = margin
      if (settings.align === 'right') x = width - textWidth - margin
      const y = settings.position === 'top' ? height - margin - fontSize : margin
      page.drawText(text, { x, y, size: fontSize, font, color: rgb(0, 0, 0) })
    }
    return doc
  }, [settings])

  const runStamp = useCallback(async () => {
    if (!pdfDocRef.current) {
      toast.error('Pick a PDF file first.')
      return
    }
    try {
      const stamped = await stampPdf(pdfDocRef.current, settings.start, settings.step)
      const bytes = await stamped.save()
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      setStampedBlob(blob)
      const name = file ? file.name.replace(/\.pdf$/i, '') + '-stamped.pdf' : 'stamped.pdf'
      downloadBlob(blob, name)
      toast.success('Stamped PDF downloaded.')
    } catch {
      toast.error('Could not stamp that PDF.')
    }
  }, [file, stampPdf, settings.start, settings.step])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      {input}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={pick} className="min-h-11">Choose PDF</Button>
        {file && <span className="text-sm text-muted-foreground self-center break-all">{file.name}</span>}
      </div>
      {previewUrl && (
        <div className="rounded-md border border-border overflow-hidden">
          <div className="bg-muted px-3 py-2 text-sm font-medium">Preview (first pages)</div>
          <embed src={previewUrl} className="w-full h-64" type="application/pdf" />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="prefix">Prefix</Label>
          <Input id="prefix" value={settings.prefix} onChange={(e) => set({ prefix: e.target.value })} placeholder="e.g. Invoice " className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="suffix">Suffix</Label>
          <Input id="suffix" value={settings.suffix} onChange={(e) => set({ suffix: e.target.value })} placeholder="e.g. /2025" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="start">Start Number</Label>
          <Input id="start" type="number" value={settings.start} onChange={(e) => set({ start: parseInt(e.target.value) || 1 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="step">Step</Label>
          <Input id="step" type="number" value={settings.step} onChange={(e) => set({ step: parseInt(e.target.value) || 1 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="font">Font</Label>
          <Select value={settings.font} onValueChange={(v) => set({ font: v })}>
            <SelectTrigger id="font" className="min-h-11">
              <SelectValue placeholder="Select font" />
            </SelectTrigger>
            <SelectContent>
              {FONT_OPTIONS.map((f) => (
                <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="size">Size</Label>
          <Input id="size" type="number" min={6} max={72} value={settings.size} onChange={(e) => set({ size: parseInt(e.target.value) || 12 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="position">Position</Label>
          <Select value={settings.position} onValueChange={(v) => set({ position: v })}>
            <SelectTrigger id="position" className="min-h-11">
              <SelectValue placeholder="Select position" />
            </SelectTrigger>
            <SelectContent>
              {POSITION_OPTIONS.map((p) => (
                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="align">Alignment</Label>
          <Select value={settings.align} onValueChange={(v) => set({ align: v })}>
            <SelectTrigger id="align" className="min-h-11">
              <SelectValue placeholder="Select alignment" />
            </SelectTrigger>
            <SelectContent>
              {ALIGN_OPTIONS.map((a) => (
                <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={runStamp} className="min-h-11 w-full sm:w-auto">Stamp & Download</Button>
      {stampedBlob && (
        <DownloadAllButton files={[{ name: file ? file.name.replace(/\.pdf$/i, '') + '-stamped.pdf' : 'stamped.pdf', blob: stampedBlob }]} archiveName="stamped-pdf.zip" />
      )}
    </div>
  )
}