'use client'

// PDF Page Size Uniformer — scales every page in a PDF to one uniform size.
// Runs entirely in the browser using pdf-lib. No server, no upload.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { DropZone, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = {
  size: 'a4',
  fit: 'contain',
  customWidth: '595',
  customHeight: '842',
}

const PAGE_SIZES: Record<string, { width: number; height: number; label: string }> = {
  a4: { width: 595.28, height: 841.89, label: 'A4' },
  letter: { width: 612, height: 792, label: 'Letter' },
  legal: { width: 612, height: 1008, label: 'Legal' },
  a5: { width: 419.53, height: 595.28, label: 'A5' },
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function PdfPageSizeUniformerTool() {
  const [settings, set] = useToolSettings('pdf-page-size-uniformer', DEFAULTS)
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      setPdfBytes(bytes)
      setFileName(file.name)
      setFileSize(file.size)
      setResultBlob(null)
      setPreviewUrl('')
      toast.success('PDF loaded.')
    } catch {
      toast.error('Could not read that PDF.')
    }
  }, [])

  const run = useCallback(async () => {
    if (!pdfBytes) {
      toast.error('Upload a PDF first.')
      return
    }
    const targetSize = settings.size === 'custom'
      ? { width: Number(settings.customWidth), height: Number(settings.customHeight) }
      : PAGE_SIZES[settings.size]
    const width = targetSize.width
    const height = targetSize.height
    if (!width || !height || width <= 0 || height <= 0) {
      toast.error('Enter valid custom dimensions.')
      return
    }
    try {
      const doc = await PDFDocument.load(pdfBytes)
      const pages = doc.getPages()
      for (const page of pages) {
        const originalWidth = page.getWidth()
        const originalHeight = page.getHeight()
        const rotate = page.getRotation().angle
        const visibleW = rotate % 180 === 0 ? originalWidth : originalHeight
        const visibleH = rotate % 180 === 0 ? originalHeight : originalWidth
        const scaleX = width / visibleW
        const scaleY = height / visibleH
        let scale = 1
        if (settings.fit === 'contain') scale = Math.min(scaleX, scaleY)
        else if (settings.fit === 'cover') scale = Math.max(scaleX, scaleY)
        else scale = 1
        page.setSize(width, height)
        if (settings.fit === 'stretch') {
          page.scale(1, 1)
        } else {
          page.scale(scale, scale)
        }
      }
      const bytes = await doc.save()
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      setResultBlob(blob)
      const url = URL.createObjectURL(blob)
      setPreviewUrl(url)
      toast.success('PDF normalized.')
    } catch {
      toast.error('Failed to process PDF.')
    }
  }, [pdfBytes, settings.size, settings.customWidth, settings.customHeight, settings.fit])

  const downloadName = fileName.replace(/\.pdf$/i, '') + '-uniform.pdf'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop your PDF here"
        hint="or click to browse"
        accept="application/pdf"
        multiple={false}
      />
      {pdfBytes && (
        <div className="rounded-md border p-3 text-sm">
          <p className="font-medium break-all">{fileName}</p>
          <p className="text-muted-foreground">{formatBytes(fileSize)}</p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="page-size">Target size</Label>
          <Select value={settings.size} onValueChange={(v) => set({ size: v })}>
            <SelectTrigger id="page-size" className="min-h-11 w-full">
              <span>{PAGE_SIZES[settings.size]?.label ?? 'Custom'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="a4">A4</SelectItem>
              <SelectItem value="letter">Letter</SelectItem>
              <SelectItem value="legal">Legal</SelectItem>
              <SelectItem value="a5">A5</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="fit-mode">Fit mode</Label>
          <Select value={settings.fit} onValueChange={(v) => set({ fit: v })}>
            <SelectTrigger id="fit-mode" className="min-h-11 w-full">
              <span>{settings.fit === 'contain' ? 'Contain (fit inside)' : settings.fit === 'cover' ? 'Cover (fill page)' : 'Stretch (distort)'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="contain">Contain (fit inside)</SelectItem>
              <SelectItem value="cover">Cover (fill page)</SelectItem>
              <SelectItem value="stretch">Stretch (distort)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {settings.size === 'custom' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="custom-width">Width (points)</Label>
            <Input
              id="custom-width"
              type="number"
              min="1"
              value={settings.customWidth}
              onChange={(e) => set({ customWidth: e.target.value })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-height">Height (points)</Label>
            <Input
              id="custom-height"
              type="number"
              min="1"
              value={settings.customHeight}
              onChange={(e) => set({ customHeight: e.target.value })}
              className="min-h-11"
            />
          </div>
        </div>
      )}
      <Button onClick={run} disabled={!pdfBytes} className="min-h-11 w-full sm:w-auto">
        Normalize PDF
      </Button>
      {resultBlob && (
        <div className="space-y-3">
          {previewUrl && (
            <div className="rounded-md border p-2">
              <iframe src={previewUrl} className="h-64 w-full rounded" title="Preview" />
            </div>
          )}
          <DownloadAllButton
            files={[{ name: downloadName, blob: resultBlob }]}
            archiveName="uniform-pdf.zip"
          />
        </div>
      )}
    </div>
  )
}
