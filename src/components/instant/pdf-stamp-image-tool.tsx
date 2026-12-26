'use client'

// PDF Image Stamp — place a logo or signature image onto PDF pages.
// Everything runs on this device with pdf-lib; no files are uploaded.

import { useCallback, useState } from 'react'
import { Download, FileImage, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfStampImageTool() {
  const [settings, setSettings] = useToolSettings('pdf-stamp-image', {
    pages: 'all',
    pageNumber: 1,
    size: 20,
  })

  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [dragPos, setDragPos] = useState({ x: 50, y: 50 })

  const pickPdf = useFilePick('application/pdf', (f) => {
    setPdfFile(f)
    setResultUrl(null)
  })

  const pickImage = useFilePick('image/*', (f) => {
    setImageFile(f)
    setResultUrl(null)
    const reader = new FileReader()
    reader.onload = () => setImagePreview(reader.result as string)
    reader.readAsDataURL(f)
  })

  const stampPdf = useCallback(async () => {
    if (!pdfFile) {
      toast.error('Choose a PDF file first.')
      return
    }
    if (!imageFile) {
      toast.error('Choose an image to stamp.')
      return
    }
    setBusy(true)
    try {
      const pdfBytes = await pdfFile.arrayBuffer()
      const pdfDoc = await PDFDocument.load(pdfBytes)
      const imageBytes = await imageFile.arrayBuffer()
      let img = null
      try {
        img = await pdfDoc.embedPng(imageBytes)
      } catch {
        try {
          img = await pdfDoc.embedJpg(imageBytes)
        } catch {
          toast.error('Unsupported image format. Use PNG or JPG.')
          return
        }
      }
      const pages = pdfDoc.getPages()
      const targets = settings.pages === 'all'
        ? pages.map((_, i) => i)
        : settings.pages === 'first'
          ? [0]
          : [Math.min(Math.max(settings.pageNumber - 1, 0), pages.length - 1)]
      for (const idx of targets) {
        const page = pages[idx]
        const { width, height } = page.getSize()
        const stampW = (width * settings.size) / 100
        const stampH = (stampW * img.height) / img.width
        const x = (dragPos.x / 100) * width - stampW / 2
        const y = height - (dragPos.y / 100) * height - stampH / 2
        page.drawImage(img, { x, y, width: stampW, height: stampH })
      }
      const out = await pdfDoc.save()
      const blob = new Blob([out], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      toast.success('PDF stamped successfully.')
    } catch {
      toast.error('Could not process the PDF. Try another file.')
    } finally {
      setBusy(false)
    }
  }, [pdfFile, imageFile, settings, dragPos])

  const downloadResult = useCallback(() => {
    if (!resultUrl || !pdfFile) return
    fetch(resultUrl)
      .then((r) => r.blob())
      .then((b) => downloadBlob(b, safeFilename(pdfFile.name, '-stamped')))
  }, [resultUrl, pdfFile])

  const clearAll = useCallback(() => {
    setPdfFile(null)
    setImageFile(null)
    setImagePreview(null)
    setResultUrl(null)
    setDragPos({ x: 50, y: 50 })
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your files never leave this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pdf-input">PDF file</Label>
          <Input
            id="pdf-input"
            type="file"
            accept="application/pdf"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) {
                setPdfFile(f)
                setResultUrl(null)
              }
            }}
            className="min-h-11 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground"
          />
          {pdfFile && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <FileImage className="h-3.5 w-3.5" /> {pdfFile.name}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="img-input">Image stamp</Label>
          <Input
            id="img-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) {
                setImageFile(f)
                setResultUrl(null)
                const reader = new FileReader()
                reader.onload = () => setImagePreview(reader.result as string)
                reader.readAsDataURL(f)
              }
            }}
            className="min-h-11 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground"
          />
          {imagePreview && (
            <img
              src={imagePreview}
              alt="Stamp preview"
              className="h-12 w-12 rounded-md border border-border object-contain"
            />
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Pages to stamp</Label>
        <RadioGroup
          value={settings.pages}
          onValueChange={(v) => setSettings({ pages: v })}
          className="flex flex-wrap gap-4"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="all" id="pages-all" />
            <Label htmlFor="pages-all">All pages</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="first" id="pages-first" />
            <Label htmlFor="pages-first">First page</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="one" id="pages-one" />
            <Label htmlFor="pages-one">Specific page</Label>
          </div>
        </RadioGroup>
        {settings.pages === 'one' && (
          <div className="flex items-center gap-2">
            <Label htmlFor="page-num">Page number</Label>
            <Input
              id="page-num"
              type="number"
              min={1}
              value={settings.pageNumber}
              onChange={(e) => setSettings({ pageNumber: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
              className="min-h-11 w-24"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label>Stamp size: {settings.size}% of page width</Label>
        <Slider
          value={[settings.size]}
          min={5}
          max={80}
          step={1}
          onValueChange={(v) => setSettings({ size: v[0] })}
          className="py-2"
        />
      </div>

      <div className="space-y-2">
        <Label>Position (drag to move)</Label>
        <div
          className="relative h-48 w-full cursor-move touch-none select-none rounded-md border border-border bg-muted/50"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const x = ((e.clientX - rect.left) / rect.width) * 100
            const y = ((e.clientY - rect.top) / rect.height) * 100
            setDragPos({ x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) })
          }}
          onPointerMove={(e) => {
            if (e.buttons !== 1) return
            const rect = e.currentTarget.getBoundingClientRect()
            const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100))
            const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100))
            setDragPos({ x, y })
          }}
        >
          <div
            className="absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded border-2 border-primary bg-primary/10"
            style={{ left: `${dragPos.x}%`, top: `${dragPos.y}%` }}
          />
          {imagePreview && (
            <img
              src={imagePreview}
              alt=""
              className="pointer-events-none absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded object-contain opacity-60"
              style={{ left: `${dragPos.x}%`, top: `${dragPos.y}%` }}
            />
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={stampPdf} disabled={busy} className="min-h-11 flex-1 sm:flex-none">
          {busy ? 'Stamping…' : 'Stamp PDF'}
        </Button>
        {resultUrl && (
          <Button variant="outline" onClick={downloadResult} className="min-h-11 flex-1 sm:flex-none">
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
        )}
        {(pdfFile || imageFile) && (
          <Button variant="ghost" onClick={clearAll} className="min-h-11">
            <Trash2 className="mr-2 h-4 w-4" /> Clear
          </Button>
        )}
      </div>
    </div>
  )
}
