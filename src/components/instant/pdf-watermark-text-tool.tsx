'use client'

// PDF Watermark — adds a text watermark to every page of a PDF.
// Uses pdf-lib in the browser; no data leaves this device.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { PDFDocument, StandardFonts, degrees } from 'pdf-lib'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PdfWatermarkTextTool() {
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('DRAFT')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)

  const settings = useToolSettings('pdf-watermark-text-settings-v1', {
    angle: 45,
    opacity: 0.3,
    fontSize: 48,
  })

  const pickFile = useFilePick({ accept: 'application/pdf', multiple: false })

  const handleDrop = useCallback((accepted: File[]) => {
    const f = accepted[0]
    if (!f) return
    if (!f.type.includes('pdf') && !f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please drop a PDF file.')
      return
    }
    setFile(f)
    setPreviewUrl(URL.createObjectURL(f))
  }, [])

  const handlePick = useCallback(async () => {
    const files = await pickFile()
    if (files?.length) handleDrop(files)
  }, [pickFile, handleDrop])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const watermark = useCallback(async () => {
    if (!file) {
      toast.error('Drop a PDF first.')
      return
    }
    if (!text.trim()) {
      toast.error('Watermark text cannot be empty.')
      return
    }

    setProcessing(true)
    setProgress(5)

    try {
      const bytes = await file.arrayBuffer()
      const pdfDoc = await PDFDocument.load(bytes)
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
      const pages = pdfDoc.getPages()
      const total = pages.length

      const angle = ((settings.angle % 360) + 360) % 360
      const rad = (angle * Math.PI) / 180
      const cos = Math.cos(rad)
      const sin = Math.sin(rad)

      for (let i = 0; i < total; i++) {
        const page = pages[i]
        const { width, height } = page.getSize()

        // Measure text to scale font relative to page width
        const sample = font.widthOfTextAtSize(text, 24)
        const scale = sample > 0 ? Math.min(width * 0.8 / sample, height * 0.1 / 24) : 1
        const fontSize = settings.fontSize * scale

        const textWidth = font.widthOfTextAtSize(text, fontSize)
        const textHeight = font.heightAtSize(fontSize)

        // Center the watermark on the page
        const centerX = width / 2 - (textWidth * cos) / 2 + (textHeight * sin) / 2
        const centerY = height / 2 - (textWidth * sin) / 2 - (textHeight * cos) / 2

        page.drawText(text, {
          x: centerX,
          y: centerY,
          size: fontSize,
          font,
          color: { r: 0, g: 0, b: 0 },
          opacity: settings.opacity,
          rotate: degrees(angle),
        })

        setProgress(Math.round(((i + 1) / total) * 90) + 5)
      }

      const pdfBytes = await pdfDoc.save()
      const outName = safeFilename(file.name.replace(/\.pdf$/i, '') + '-watermarked.pdf')
      downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), outName)
      setProgress(100)
      toast.success(`Watermarked ${total} page${total === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Could not watermark this PDF. It may be corrupted or password-protected.')
    } finally {
      setProcessing(false)
    }
  }, [file, text, settings])

  const previewLabel = useMemo(() => {
    if (!file) return 'No file selected'
    return `${file.name} (${formatBytes(file.size)})`
  }, [file])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab with pdf-lib. Nothing is uploaded." />

      {!file ? (
        <DropZone
          onDrop={handleDrop}
          accept={{ 'application/pdf': ['.pdf'] }}
          multiple={false}
          label="Drop your PDF here or click to browse"
        />
      ) : (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => {
                  setFile(null)
                  setPreviewUrl(null)
                }}
              >
                Change
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">PDF</Badge>
              <Badge variant="outline">Ready</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        <Label htmlFor="watermark-text">Watermark text</Label>
        <Input
          id="watermark-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. CONFIDENTIAL"
          className="min-h-11"
          maxLength={80}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="angle">Angle: {settings.angle}°</Label>
          <Slider
            id="angle"
            min={0}
            max={360}
            step={1}
            value={[settings.angle]}
            onValueChange={(v) => settings.set({ angle: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="opacity">Opacity: {Math.round(settings.opacity * 100)}%</Label>
          <Slider
            id="opacity"
            min={0.05}
            max={0.9}
            step={0.01}
            value={[settings.opacity]}
            onValueChange={(v) => settings.set({ opacity: v[0] })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="font-size">Font size: {settings.fontSize}pt</Label>
        <Slider
          id="font-size"
          min={12}
          max={96}
          step={1}
          value={[settings.fontSize]}
          onValueChange={(v) => settings.set({ fontSize: v[0] })}
          className="min-h-11"
        />
      </div>

      {previewUrl && (
        <div className="space-y-2">
          <Label>First page preview</Label>
          <iframe
            src={previewUrl}
            className="h-64 w-full rounded-md border bg-muted"
            title="PDF first page preview"
            aria-label="Preview of the first page of your PDF"
          />
        </div>
      )}

      {processing && (
        <div className="space-y-2">
          <Progress value={progress} className="h-2" />
          <p className="text-center text-xs text-muted-foreground">
            Watermarking page {Math.round((progress - 5) / 0.9)}…
          </p>
        </div>
      )}

      <Button
        onClick={watermark}
        disabled={processing || !file}
        className="min-h-11 w-full sm:w-auto"
      >
        <Download className="mr-2 h-4 w-4" />
        {processing ? 'Processing…' : 'Download watermarked PDF'}
      </Button>
    </div>
  )
}
