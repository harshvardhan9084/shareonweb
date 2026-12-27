'use client'

// N-up PDF — impose 2 or 4 PDF pages per sheet for printing handouts.
// Everything happens locally with the browser's built-in PDF engine.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { pagesPerSheet: '2' as '2' | '4' }

export function PdfNupTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [previewSrc, setPreviewSrc] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [settings, set] = useToolSettings('pdf-nup', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    setSourceFile(file)
    if (previewSrc) URL.revokeObjectURL(previewSrc)
    const url = URL.createObjectURL(file)
    setPreviewSrc(url)
  }, [previewSrc])

  const buildNup = useCallback(async (file: File, pagesPerSheet: '2' | '4') => {
    const { PDFDocument } = await import('pdf-lib')
    const srcBytes = await file.arrayBuffer()
    const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true })
    const pageCount = srcDoc.getPageCount()
    if (pageCount === 0) {
      toast.error('This PDF has no pages.')
      return null
    }

    const cols = pagesPerSheet === '2' ? 2 : 2
    const rows = pagesPerSheet === '2' ? 1 : 2
    const gutter = 12
    const margin = 24
    const sheetWidth = 595.28
    const sheetHeight = 841.89
    const contentW = sheetWidth - margin * 2
    const contentH = sheetHeight - margin * 2
    const cellW = (contentW - gutter * (cols - 1)) / cols
    const cellH = (contentH - gutter * (rows - 1)) / rows

    const outDoc = await PDFDocument.create()
    const sheets = Math.ceil(pageCount / (cols * rows))

    for (let s = 0; s < sheets; s++) {
      const sheet = outDoc.addPage([sheetWidth, sheetHeight])
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = s * cols * rows + r * cols + c
          if (idx >= pageCount) break
          const [embedded] = await outDoc.embedPdf(srcDoc, [idx])
          const pw = embedded.width
          const ph = embedded.height
          const scale = Math.min(cellW / pw, cellH / ph)
          const w = pw * scale
          const h = ph * scale
          const x = margin + c * (cellW + gutter) + (cellW - w) / 2
          const y = sheetHeight - margin - (r + 1) * (cellH + gutter) + (cellH - h) / 2
          sheet.drawPage(embedded, { x, y, width: w, height: h })
        }
      }
    }

    const outBytes = await outDoc.save()
    return new Blob([outBytes as BlobPart], { type: 'application/pdf' })
  }, [])

  const handleDownload = useCallback(async () => {
    if (!sourceFile) {
      toast.error('Choose a PDF file first.')
      return
    }
    setIsProcessing(true)
    try {
      const blob = await buildNup(sourceFile, settings.pagesPerSheet)
      if (blob) {
        const base = sourceFile.name.replace(/\.pdf$/i, '')
        downloadBlob(blob, `${base}-nup-${settings.pagesPerSheet}-up.pdf`)
      }
    } catch {
      toast.error('Could not process this PDF. It may be corrupted.')
    } finally {
      setIsProcessing(false)
    }
  }, [sourceFile, settings.pagesPerSheet, buildNup])

  const previewLabel = useMemo(() => {
    if (!sourceFile) return 'No file selected'
    return `${sourceFile.name} · ${formatBytes(sourceFile.size)}`
  }, [sourceFile])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop a PDF here"
        hint="or click to browse — processed entirely on this device"
        accept="application/pdf,.pdf"
        multiple={false}
      />
      {sourceFile && (
        <p className="text-sm text-muted-foreground">{previewLabel}</p>
      )}
      <div className="space-y-2">
        <Label htmlFor="nup-select">Pages per sheet</Label>
        <Select
          value={settings.pagesPerSheet}
          onValueChange={(v: '2' | '4') => set({ pagesPerSheet: v })}
        >
          <SelectTrigger id="nup-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select layout" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2 pages per sheet</SelectItem>
            <SelectItem value="4">4 pages per sheet</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={handleDownload} disabled={!sourceFile || isProcessing} className="min-h-11 w-full sm:w-auto">
        {isProcessing ? 'Processing…' : 'Download N-up PDF'}
      </Button>
      {previewSrc && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="overflow-hidden rounded-md border border-border">
            <iframe src={previewSrc} title="Original PDF preview" className="h-64 w-full bg-muted" />
          </div>
        </div>
      )}
    </div>
  )
}