'use client'

// PDF Margin Cropper — detects and trims white margins from PDF pages.
// Uses pdf-lib for parsing/writing and the browser's PDF renderer for preview.
// Everything runs on-device; no files are uploaded anywhere.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfCropMarginsTool() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [cropBox, setCropBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [pageSize, setPageSize] = useState<{ w: number; h: number } | null>(null)
  const [processing, setProcessing] = useState(false)
  const [cropping, setCropping] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<File | null>(null)

  const [settings, setSettings] = useToolSettings('pdf-crop-margins', { tolerance: 90 })

  useEffect(() => {
    fileRef.current = file
    if (!file) {
      setPreviewUrl(null)
      setCropBox(null)
      setPageSize(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    if (!previewUrl || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 640 / img.width)
      canvas.width = Math.floor(img.width * scale)
      canvas.height = Math.floor(img.height * scale)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      setPageSize({ w: img.width, h: img.height })
      // Scan for content bounds
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data
      const threshold = (settings.tolerance / 100) * 255
      let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const i = (y * canvas.width + x) * 4
          const r = data[i], g = data[i + 1], b = data[i + 2]
          const isWhite = r >= threshold && g >= threshold && b >= threshold
          if (!isWhite) {
            if (x < minX) minX = x
            if (x > maxX) maxX = x
            if (y < minY) minY = y
            if (y > maxY) maxY = y
          }
        }
      }
      if (maxX === -1) {
        setCropBox(null)
        toast.error('No content found — the page appears fully white.')
        return
      }
      const pad = 4
      const bx = Math.max(0, minX - pad)
      const by = Math.max(0, minY - pad)
      const bw = Math.min(canvas.width - bx, maxX - minX + pad * 2)
      const bh = Math.min(canvas.height - by, maxY - minY + pad * 2)
      setCropBox({ x: bx, y: by, w: bw, h: bh })
      // Draw overlay
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 2
      ctx.strokeRect(bx, by, bw, bh)
    }
    img.onerror = () => toast.error('Could not preview this PDF — it may be corrupted.')
    img.src = previewUrl
  }, [previewUrl, settings.tolerance])

  const handleCrop = useCallback(async () => {
    if (!fileRef.current || !cropBox || !pageSize) {
      toast.error('Drop a PDF first, then set your tolerance.')
      return
    }
    setCropping(true)
    try {
      const bytes = await fileRef.current.arrayBuffer()
      const pdf = await PDFDocument.load(bytes)
      const pages = pdf.getPages()
      for (const page of pages) {
        const { width, height } = page.getSize()
        const scaleX = width / pageSize.w
        const scaleY = height / pageSize.h
        const x = cropBox.x * scaleX
        const y = height - (cropBox.y + cropBox.h) * scaleY
        const w = cropBox.w * scaleX
        const h = cropBox.h * scaleY
        page.setCropBox(x, y, w, h)
      }
      const out = await pdf.save()
      const base = safeFilename(fileRef.current.name.replace(/\.pdf$/i, '') + '-cropped.pdf')
      downloadBlob(new Blob([out], { type: 'application/pdf' }), base)
      toast.success('Cropped PDF downloaded.')
    } catch {
      toast.error('Could not process that PDF — it may be corrupted or password-protected.')
    } finally {
      setCropping(false)
    }
  }, [cropBox, pageSize])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      <DropZone
        accept="application/pdf,.pdf"
        onFile={setFile}
        label="Drop a PDF here or tap to browse"
        processing={processing}
        setProcessing={setProcessing}
      />
      {file && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="h-4 w-4" />
            <span className="truncate">{file.name}</span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tolerance">White tolerance: {settings.tolerance}%</Label>
            <Slider
              id="tolerance"
              min={50}
              max={100}
              step={1}
              value={[settings.tolerance]}
              onValueChange={(v) => settings.setTolerance(v[0])}
              className="min-h-11"
            />
            <p className="text-xs text-muted-foreground">
              Lower values treat more shades as content; higher values only crop pure white.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <canvas ref={canvasRef} className="mx-auto max-w-full" />
            {!cropBox && (
              <p className="py-4 text-center text-sm text-muted-foreground">Analyzing page…</p>
            )}
          </div>
          <Button onClick={handleCrop} disabled={cropping || !cropBox} className="min-h-11 w-full sm:w-auto">
            {cropping ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            {cropping ? 'Cropping…' : 'Crop & Download'}
          </Button>
        </div>
      )}
    </div>
  )
}
