'use client'

// Margin Stamp Tool — stamps text onto PDF pages at a set margin distance.
// Everything runs on-device with pdf-lib; no file leaves the browser.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, DownloadAllButton, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, degrees } from 'pdf-lib'

const DEFAULTS = {
  text: 'DRAFT',
  rotation: 45,
  fontSize: 48,
  opacity: 0.3,
  margin: 40,
  pageRange: 'all'
}

function parsePageRange(range: string, total: number): number[] {
  if (range === 'all' || range.trim() === '') {
    return Array.from({ length: total }, (_, i) => i)
  }
  const pages: number[] = []
  for (const part of range.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    if (trimmed.includes('-')) {
      const [a, b] = trimmed.split('-').map((s) => parseInt(s.trim(), 10))
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        const start = Math.max(1, a)
        const end = Math.min(total, b)
        for (let i = start; i <= end; i++) pages.push(i - 1)
      }
    } else {
      const p = parseInt(trimmed, 10)
      if (!Number.isNaN(p) && p >= 1 && p <= total) pages.push(p - 1)
    }
  }
  return [...new Set(pages)].sort((x, y) => x - y)
}

export function PdfBatchStampMarginTool() {
  const [settings, set] = useToolSettings('pdf-batch-stamp-margin', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const [stampedBlob, setStampedBlob] = useState<Blob | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const fileRef = useRef<File | null>(null)

  const onFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    if (!f.type.includes('pdf') && !f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please pick a PDF file.')
      return
    }
    fileRef.current = f
    setFile(f)
    setFileName(f.name)
    setFileSize(f.size)
    const url = URL.createObjectURL(f)
    setPreviewUrl(url)
    setStampedBlob(null)
  }, [])

  const runStamp = useCallback(async () => {
    if (!fileRef.current) {
      toast.error('Pick a PDF file first.')
      return
    }
    const text = settings.text.trim()
    if (!text) {
      toast.error('Type the text to stamp.')
      return
    }
    setIsProcessing(true)
    try {
      const bytes = await fileRef.current.arrayBuffer()
      const pdfDoc = await PDFDocument.load(bytes)
      const total = pdfDoc.getPageCount()
      const pages = parsePageRange(settings.pageRange, total)
      if (pages.length === 0) {
        toast.error('No pages matched that range.')
        return
      }
      for (const idx of pages) {
        const page = pdfDoc.getPage(idx)
        const { width, height } = page.getSize()
        const margin = Math.min(settings.margin, Math.min(width, height) / 2 - 4)
        const fontSize = Math.min(settings.fontSize, Math.min(width, height) / 4)
        page.drawText(text, {
          x: margin,
          y: margin,
          size: fontSize,
          rotate: degrees(settings.rotation),
          opacity: settings.opacity,
          color: undefined
        })
      }
      const out = await pdfDoc.save()
      const outBytes = new Uint8Array(out)
      const blob = new Blob([outBytes], { type: 'application/pdf' })
      setStampedBlob(blob)
      const preview = URL.createObjectURL(blob)
      setPreviewUrl(preview)
      toast.success(`Stamped ${pages.length} page${pages.length === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Could not process that PDF.')
    } finally {
      setIsProcessing(false)
    }
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab — nothing is uploaded." />
      <DropZone
        onFiles={onFiles}
        title="Drop your PDF here or click to browse"
        hint="A single PDF file — processed locally"
        accept="application/pdf"
        multiple={false}
      />
      {fileName && (
        <div className="rounded-md border bg-background p-3 text-sm">
          <span className="font-medium">{fileName}</span>
          <span className="text-muted-foreground"> · {formatBytes(fileSize)}</span>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="stamp-text">Text to stamp</Label>
          <Input
            id="stamp-text"
            value={settings.text}
            onChange={(e) => set({ text: e.target.value })}
            className="min-h-11"
            placeholder="e.g. DRAFT"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stamp-range">Page range</Label>
          <Input
            id="stamp-range"
            value={settings.pageRange}
            onChange={(e) => set({ pageRange: e.target.value })}
            className="min-h-11"
            placeholder="all, 1-3, 2,4"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stamp-rotation">Rotation: {settings.rotation}°</Label>
          <Slider
            id="stamp-rotation"
            min={0}
            max={360}
            step={5}
            value={[settings.rotation]}
            onValueChange={([v]) => set({ rotation: v })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stamp-size">Font size: {settings.fontSize}pt</Label>
          <Slider
            id="stamp-size"
            min={8}
            max={200}
            step={2}
            value={[settings.fontSize]}
            onValueChange={([v]) => set({ fontSize: v })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stamp-opacity">Opacity: {Math.round(settings.opacity * 100)}%</Label>
          <Slider
            id="stamp-opacity"
            min={0}
            max={100}
            step={5}
            value={[Math.round(settings.opacity * 100)]}
            onValueChange={([v]) => set({ opacity: v / 100 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stamp-margin">Margin: {settings.margin}pt</Label>
          <Slider
            id="stamp-margin"
            min={4}
            max={200}
            step={2}
            value={[settings.margin]}
            onValueChange={([v]) => set({ margin: v })}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={runStamp} disabled={isProcessing || !file} className="min-h-11 w-full sm:w-auto">
        {isProcessing ? 'Stamping…' : 'Stamp PDF'}
      </Button>
      {previewUrl && (
        <div className="space-y-2">
          <Label>Preview (first stamped page)</Label>
          <div className="overflow-hidden rounded-md border bg-muted p-2">
            <iframe src={previewUrl} className="h-64 w-full" title="PDF preview" />
          </div>
        </div>
      )}
      {stampedBlob && (
        <DownloadAllButton
          files={[{ name: `stamped-${fileName || 'output.pdf'}`, blob: stampedBlob }]}
          archiveName="stamped-batch.zip"
        />
      )}
    </div>
  )
}