'use client'

// PDF Watermark — stamps a text watermark across every page of a PDF.
// Uses pdf-lib to read the PDF and draw the watermark. All processing is on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PDFDocument, rgb, degrees } from 'pdf-lib'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  text: 'CONFIDENTIAL',
  size: 48,
  angle: 30,
  opacity: 0.3,
}

export function PdfWatermarkTextTool() {
  const [settings, set] = useToolSettings('pdf-watermark-text', DEFAULTS)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [output, setOutput] = useState<{ name: string; blob: Blob } | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const pickFile = useCallback((file?: File) => {
    const f = file ?? fileInputRef.current?.files?.[0]
    if (!f) return
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    setSelectedFile(f)
    setOutput(null)
    const url = URL.createObjectURL(f)
    setPreviewUrl(url)
  }, [])

  const run = useCallback(async () => {
    if (!selectedFile) {
      toast.error('Pick a PDF file first.')
      return
    }
    if (!settings.text.trim()) {
      toast.error('Watermark text cannot be empty.')
      return
    }
    setBusy(true)
    try {
      const bytes = await selectedFile.arrayBuffer()
      const pdf = await PDFDocument.load(bytes)
      const pages = pdf.getPages()
      const font = await pdf.embedFont('Helvetica')
      const opacity = Math.max(0, Math.min(1, settings.opacity))
      const angleRad = (settings.angle * Math.PI) / 180

      for (const page of pages) {
        const { width, height } = page.getSize()
        const textWidth = font.widthOfTextAtSize(settings.text, settings.size)
        const x = (width - textWidth) / 2
        const y = height / 2 - settings.size / 2

        page.drawText(settings.text, {
          x,
          y,
          size: settings.size,
          font,
          color: rgb(0, 0, 0),
          opacity,
          rotate: degrees(angleRad),
        })
      }

      const outBytes = await pdf.save()
      const blob = new Blob([outBytes as BlobPart], { type: 'application/pdf' })
      const baseName = selectedFile.name.replace(/\.pdf$/i, '') + '-watermarked.pdf'
      setOutput({ name: safeFilename(baseName, 'watermarked.pdf'), blob })
    } catch {
      toast.error('Could not process this PDF.')
    } finally {
      setBusy(false)
    }
  }, [selectedFile, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No file is uploaded anywhere." />

      <div className="space-y-2">
        <Label htmlFor="pdf-file">PDF file</Label>
        <Input
          id="pdf-file"
          type="file"
          accept="application/pdf"
          ref={fileInputRef}
          onChange={(e) => pickFile(e.target.files?.[0])}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="wm-text">Watermark text</Label>
        <Input
          id="wm-text"
          value={settings.text}
          onChange={(e) => set({ text: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Font size — {settings.size}pt</Label>
        <Slider
          value={[settings.size]}
          min={12}
          max={120}
          step={1}
          onValueChange={(v) => set({ size: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Angle — {settings.angle}°</Label>
        <Slider
          value={[settings.angle]}
          min={0}
          max={360}
          step={1}
          onValueChange={(v) => set({ angle: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Opacity — {Math.round(settings.opacity * 100)}%</Label>
        <Slider
          value={[settings.opacity]}
          min={0}
          max={1}
          step={0.05}
          onValueChange={(v) => set({ opacity: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} disabled={busy} className="min-h-11">
          {busy ? 'Working…' : 'Apply watermark'}
        </Button>
        {output && (
          <DownloadAllButton files={[output]} archiveName="watermarked-pdf.zip" />
        )}
      </div>

      {previewUrl && (
        <div className="rounded-md border p-3">
          <p className="mb-2 text-sm text-muted-foreground">Preview — first page</p>
          <iframe src={previewUrl} className="h-64 w-full rounded border" title="PDF preview" />
        </div>
      )}
    </div>
  )
}