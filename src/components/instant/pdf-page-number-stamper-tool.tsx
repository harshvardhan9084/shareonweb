'use client'

// PDF Page Number Stamper — adds page numbers to every page of a PDF
// using pdf-lib, entirely in the browser. No server, no upload.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PDFDocument, rgb } from 'pdf-lib'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { DownloadAllButton, PrivacyStrip, useFilePick, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  position: 'bottom-center' as string,
  fontSize: 12 as number,
  startAt: 1 as number,
}

const POSITIONS = [
  { value: 'bottom-center', label: 'Bottom center' },
  { value: 'bottom-right', label: 'Bottom right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'top-center', label: 'Top center' },
  { value: 'top-right', label: 'Top right' },
  { value: 'top-left', label: 'Top left' },
]

export function PdfPageNumberStamperTool() {
  const [settings, set] = useToolSettings('pdf-page-number-stamper', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(0)
  const [warning, setWarning] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { pick, input } = useFilePick('application/pdf', false, false, async (files) => {
    const f = files[0]
    if (!f) return
    try {
      const bytes = await f.arrayBuffer()
      const doc = await PDFDocument.load(bytes)
      setFile(f)
      setPdfBytes(new Uint8Array(bytes))
      setPageCount(doc.getPageCount())
      setCurrentPage(0)
      setWarning(null)
      toast.success(`Loaded ${f.name} — ${doc.getPageCount()} pages`)
    } catch {
      toast.error('That file does not look like a valid PDF.')
      setFile(null)
      setPdfBytes(null)
      setPageCount(0)
    }
  })

  const generatePreview = useCallback(async () => {
    if (!pdfBytes) return
    const doc = await PDFDocument.load(pdfBytes)
    const pages = doc.getPages()
    const font = await doc.embedFont('Helvetica')
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      const { width, height } = page.getSize()
      const num = settings.startAt + i
      const text = String(num)
      const size = settings.fontSize
      const textWidth = font.widthOfTextAtSize(text, size)
      const margin = 24
      let x = width / 2 - textWidth / 2
      let y = margin
      switch (settings.position) {
        case 'bottom-right': x = width - margin - textWidth; y = margin; break
        case 'bottom-left': x = margin; y = margin; break
        case 'top-center': x = width / 2 - textWidth / 2; y = height - margin - size; break
        case 'top-right': x = width - margin - textWidth; y = height - margin - size; break
        case 'top-left': x = margin; y = height - margin - size; break
      }
      page.drawText(text, { x, y, size, font, color: rgb(0.2, 0.2, 0.2) })
    }
    const bytes = await doc.save()
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    setPreviewUrl(url)
  }, [pdfBytes, settings.position, settings.fontSize, settings.startAt])

  const regeneratePreview = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    generatePreview()
  }, [previewUrl, generatePreview])

  const handleDownload = useCallback(async () => {
    if (!pdfBytes) return
    const doc = await PDFDocument.load(pdfBytes)
    const pages = doc.getPages()
    const font = await doc.embedFont('Helvetica')
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      const { width, height } = page.getSize()
      const num = settings.startAt + i
      const text = String(num)
      const size = settings.fontSize
      const textWidth = font.widthOfTextAtSize(text, size)
      const margin = 24
      let x = width / 2 - textWidth / 2
      let y = margin
      switch (settings.position) {
        case 'bottom-right': x = width - margin - textWidth; y = margin; break
        case 'bottom-left': x = margin; y = margin; break
        case 'top-center': x = width / 2 - textWidth / 2; y = height - margin - size; break
        case 'top-right': x = width - margin - textWidth; y = height - margin - size; break
        case 'top-left': x = margin; y = height - margin - size; break
      }
      page.drawText(text, { x, y, size, font, color: rgb(0.2, 0.2, 0.2) })
    }
    const bytes = await doc.save()
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
    const baseName = file?.name.replace(/\.pdf$/i, '') || 'document'
    downloadBlob(blob, `${baseName}-numbered.pdf`)
    toast.success('Numbered PDF downloaded')
  }, [pdfBytes, settings, file])

  const downloadAll = useCallback(() => {
    if (!pdfBytes) return Promise.resolve()
    return (async () => {
      const doc = await PDFDocument.load(pdfBytes)
      const pages = doc.getPages()
      const font = await doc.embedFont('Helvetica')
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i]
        const { width, height } = page.getSize()
        const num = settings.startAt + i
        const text = String(num)
        const size = settings.fontSize
        const textWidth = font.widthOfTextAtSize(text, size)
        const margin = 24
        let x = width / 2 - textWidth / 2
        let y = margin
        switch (settings.position) {
          case 'bottom-right': x = width - margin - textWidth; y = margin; break
          case 'bottom-left': x = margin; y = margin; break
          case 'top-center': x = width / 2 - textWidth / 2; y = height - margin - size; break
          case 'top-right': x = width - margin - textWidth; y = height - margin - size; break
          case 'top-left': x = margin; y = height - margin - size; break
        }
        page.drawText(text, { x, y, size, font, color: rgb(0.2, 0.2, 0.2) })
      }
      const bytes = await doc.save()
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      const baseName = file?.name.replace(/\.pdf$/i, '') || 'document'
      return { name: `${baseName}-numbered.pdf`, blob }
    })()
  }, [pdfBytes, settings, file])

  const pageBlobs = useMemo(() => {
    if (!pdfBytes) return []
    return [{ name: 'preview.pdf', blob: new Blob([pdfBytes as BlobPart], { type: 'application/pdf' }) }]
  }, [pdfBytes])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />

      {!file && (
        <div
          className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border p-6 text-center"
          onClick={pick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') pick() }}
        >
          <Badge variant="secondary" className="min-h-11 px-4 py-2">Choose a PDF</Badge>
          <p className="text-sm text-muted-foreground">or drop your file here</p>
        </div>
      )}
      {input}

      {file && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(file.size)} · {pageCount} pages</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setFile(null); setPdfBytes(null); setPreviewUrl(null); setPageCount(0); setWarning(null) }}>Remove</Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="position-select">Position</Label>
              <Select value={settings.position} onValueChange={(v) => set({ position: v })}>
                <SelectTrigger id="position-select" className="min-h-11 w-full">
                  <span>{POSITIONS.find(p => p.value === settings.position)?.label}</span>
                </SelectTrigger>
                <SelectContent>
                  {POSITIONS.map(p => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="start-input">Starting number</Label>
              <Input
                id="start-input"
                type="number"
                min={1}
                value={settings.startAt}
                onChange={(e) => set({ startAt: Math.max(1, parseInt(e.target.value) || 1) })}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="font-slider">Font size: {settings.fontSize} pt</Label>
            <Slider
              id="font-slider"
              min={8}
              max={48}
              step={1}
              value={[settings.fontSize]}
              onValueChange={(v) => set({ fontSize: v[0] })}
              className="min-h-11"
            />
          </div>

          {warning && (
            <Alert variant="destructive">
              <AlertDescription>{warning}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-wrap gap-2">
            <Button onClick={regeneratePreview} className="min-h-11">Preview</Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">Download PDF</Button>
          </div>

          {previewUrl && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Preview — page {currentPage + 1} of {pageCount}</p>
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" className="min-h-11" disabled={currentPage === 0} onClick={() => setCurrentPage(p => Math.max(0, p - 1))}>Prev</Button>
                  <Button variant="outline" size="sm" className="min-h-11" disabled={currentPage >= pageCount - 1} onClick={() => setCurrentPage(p => Math.min(pageCount - 1, p + 1))}>Next</Button>
                </div>
              </div>
              <iframe src={previewUrl} className="h-96 w-full rounded-lg border" title="PDF preview" />
            </div>
          )}
        </>
      )}
    </div>
  )
}