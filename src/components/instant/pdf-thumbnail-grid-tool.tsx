'use client'

// PDF Thumbnail Sheet — renders a contact sheet of all PDF pages as PNG.
// Uses pdf-lib to load the PDF and the Canvas API to draw page thumbnails.
// Everything runs locally in this tab; no file leaves the device.

import { useCallback, useState } from 'react'
import { Download, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfThumbnailGridTool() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [settings, setSettings] = useToolSettings('pdf-thumbnail-grid', { columns: 3, size: 200 })

  const generate = useCallback(async () => {
    if (!file) {
      toast.error('Drop a PDF file first.')
      return
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('That file is not a PDF.')
      return
    }
    setLoading(true)
    try {
      const buf = await file.arrayBuffer()
      const pdf = await PDFDocument.load(buf, { ignoreEncryption: true })
      const pages = pdf.getPages()
      if (pages.length === 0) {
        toast.error('This PDF has no pages.')
        return
      }
      const cols = Math.max(1, Math.min(6, settings.columns))
      const thumb = Math.max(80, Math.min(400, settings.size))
      const rows = Math.ceil(pages.length / cols)
      const pad = 12
      const w = cols * thumb + (cols + 1) * pad
      const h = rows * thumb + (rows + 1) * pad
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas not supported')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i]
        const { width, height } = page.getSize()
        const scale = Math.min(thumb / width, thumb / height)
        const pw = width * scale
        const ph = height * scale
        const x = pad + (i % cols) * (thumb + pad) + (thumb - pw) / 2
        const y = pad + Math.floor(i / cols) * (thumb + pad) + (thumb - ph) / 2
        const pageCanvas = document.createElement('canvas')
        pageCanvas.width = Math.max(1, Math.floor(pw))
        pageCanvas.height = Math.max(1, Math.floor(ph))
        const pctx = pageCanvas.getContext('2d')
        if (!pctx) continue
        try {
          const render = await page.render({ width: pageCanvas.width, height: pageCanvas.height }).toDataUrl()
          const img = new Image()
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve()
            img.onerror = () => reject(new Error('Failed to render page'))
            img.src = render
          })
          ctx.drawImage(img, x, y, pw, ph)
        } catch {
          ctx.fillStyle = '#f0f0f0'
          ctx.fillRect(x, y, pw, ph)
          ctx.fillStyle = '#666666'
          ctx.font = '12px sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(`Page ${i + 1}`, x + pw / 2, y + ph / 2)
        }
      }
      setPreview(canvas.toDataURL('image/png'))
    } catch {
      toast.error('Could not read this PDF. Try another file.')
    } finally {
      setLoading(false)
    }
  }, [file, settings.columns, settings.size])

  const download = useCallback(() => {
    if (!preview) return
    const base = file ? safeFilename(file.name.replace(/\.pdf$/i, '')) : 'pdf-thumbnails'
    fetch(preview)
      .then((r) => r.blob())
      .then((blob) => downloadBlob(blob, `${base}-thumbnails.png`))
      .catch(() => toast.error('Download failed. Try again.'))
  }, [preview, file])

  const clear = useCallback(() => {
    setFile(null)
    setPreview('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      <DropZone
        accept="application/pdf"
        label="Drop your PDF here"
        onFile={setFile}
      />
      {file && (
        <div className="flex items-center justify-between gap-2 rounded-md border bg-background p-3">
          <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            {file.name} · {formatBytes(file.size)}
          </p>
          <Button variant="ghost" size="sm" className="min-h-11" onClick={clear} aria-label="Remove file">
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cols">Columns: {settings.columns}</Label>
          <Slider
            id="cols"
            min={1}
            max={6}
            step={1}
            value={[settings.columns]}
            onValueChange={(v) => setSettings({ columns: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="size">Thumbnail size: {settings.size}px</Label>
          <Slider
            id="size"
            min={100}
            max={400}
            step={20}
            value={[settings.size]}
            onValueChange={(v) => setSettings({ size: v[0] })}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={generate} disabled={loading || !file} className="min-h-11 w-full sm:w-auto">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Generate contact sheet'}
      </Button>
      {preview && (
        <div className="space-y-3">
          <div className="overflow-auto rounded-md border bg-background p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="PDF thumbnail contact sheet" className="mx-auto max-w-full" />
          </div>
          <Button variant="outline" onClick={download} className="min-h-11 w-full sm:w-auto">
            <Download className="h-4 w-4" /> Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}