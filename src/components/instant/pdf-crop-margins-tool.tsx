'use client'

// PDF Margin Cropper — trims white margins from every page of a PDF
// using the browser's built-in PDF.js engine. All processing happens in
// this tab; no file is ever uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { tolerance: 0.15, inset: 4 }

// Minimal type for PDF.js document — we avoid importing the library.
type PdfDoc = { numPages: number; getPage: (n: number) => Promise<any> }
type PdfPage = {
  getViewport: (opts: { scale: number }) => { width: number; height: number }
  render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => { promise: Promise<void> }
}

function loadPdf(data: ArrayBuffer): Promise<PdfDoc> {
  return (globalThis as any).pdfjsLib.getDocument({ data }).promise
}

async function renderPageToCanvas(doc: PdfDoc, pageNum: number): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const page: PdfPage = await doc.getPage(pageNum)
  const viewport = page.getViewport({ scale: 1.5 })
  const canvas = document.createElement('canvas')
  canvas.width = Math.floor(viewport.width)
  canvas.height = Math.floor(viewport.height)
  const ctx = canvas.getContext('2d')!
  await page.render({ canvasContext: ctx, viewport }).promise
  return { canvas, width: canvas.width, height: canvas.height }
}

function findContentBounds(canvas: HTMLCanvasElement, tolerance: number) {
  const ctx = canvas.getContext('2d')!
  const { width, height } = canvas
  const imageData = ctx.getImageData(0, 0, width, height)
  const data = imageData.data
  const threshold = Math.round(255 * (1 - tolerance))
  let minX = width, minY = height, maxX = -1, maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const r = data[i], g = data[i + 1], b = data[i + 2]
      if (r < threshold || g < threshold || b < threshold) {
        if (x < minX) minX = x
        if (y < minY) minY = y
        if (x > maxX) maxX = x
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  return { minX, minY, maxX, maxY }
}

export function PdfCropMarginsTool() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [settings, set] = useToolSettings('pdf-crop-margins', DEFAULTS)
  const fileRef = useRef<File | null>(null)
  const docRef = useRef<PdfDoc | null>(null)
  const cropRef = useRef<{ minX: number; minY: number; maxX: number; maxY: number } | null>(null)

  const { pick, input } = useFilePick('application/pdf', false, false, (files) => {
    const f = files[0]
    if (!f) return
    fileRef.current = f
    setFile(f)
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const doc = await loadPdf(reader.result as ArrayBuffer)
        docRef.current = doc
        await updatePreview()
      } catch {
        toast.error('Could not read that PDF. Try another file.')
        setFile(null)
      }
    }
    reader.readAsArrayBuffer(f)
  })

  const updatePreview = useCallback(async () => {
    const doc = docRef.current
    if (!doc) return
    const { canvas } = await renderPageToCanvas(doc, 1)
    const bounds = findContentBounds(canvas, settings.tolerance)
    if (!bounds) {
      setPreview(null)
      return
    }
    const inset = settings.inset * 1.5 // scale to canvas resolution
    const minX = Math.max(0, bounds.minX - inset)
    const minY = Math.max(0, bounds.minY - inset)
    const maxX = Math.min(canvas.width, bounds.maxX + inset)
    const maxY = Math.min(canvas.height, bounds.maxY + inset)
    cropRef.current = { minX, minY, maxX, maxY }
    const out = document.createElement('canvas')
    out.width = maxX - minX
    out.height = maxY - minY
    const ctx = out.getContext('2d')!
    ctx.drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height)
    setPreview(out.toDataURL('image/png'))
  }, [settings.tolerance, settings.inset])

  const handleCrop = useCallback(async () => {
    const doc = docRef.current
    const f = fileRef.current
    if (!doc || !f) {
      toast.error('Pick a PDF first.')
      return
    }
    setProcessing(true)
    try {
      const data = await f.arrayBuffer()
      const src = await loadPdf(data)
      const outDoc = await (globalThis as any).pdfjsLib.getDocument({
        data,
        isEvalSupported: false,
        useSystemFonts: true,
      }).promise
      // We can't easily write PDFs without pdf-lib, but we can render each
      // page to a canvas and then build a new PDF from the images using
      // the browser's print-to-PDF via a temporary iframe.
      const pages: { canvas: HTMLCanvasElement; bounds: { minX: number; minY: number; maxX: number; maxY: number } }[] = []
      for (let i = 1; i <= src.numPages; i++) {
        const { canvas } = await renderPageToCanvas(src, i)
        const bounds = findContentBounds(canvas, settings.tolerance)
        if (bounds) {
          pages.push({ canvas, bounds })
        }
      }
      if (pages.length === 0) {
        toast.error('No visible content found in the PDF.')
        return
      }
      const inset = settings.inset * 1.5
      const maxW = Math.max(...pages.map(p => p.canvas.width))
      const maxH = Math.max(...pages.map(p => p.canvas.height))
      const container = document.createElement('div')
      container.style.cssText = 'position:absolute;left:-9999px;top:0;width:' + maxW + 'px;'
      const iframe = document.createElement('iframe')
      iframe.style.cssText = 'width:' + maxW + 'px;height:' + maxH + 'px;border:0;'
      container.appendChild(iframe)
      document.body.appendChild(container)
      const iframeDoc = iframe.contentDocument!
      iframeDoc.open()
      iframeDoc.write('<html><body style="margin:0;padding:0;"></body></html>')
      iframeDoc.close()
      const body = iframeDoc.body
      for (const { canvas, bounds } of pages) {
        const cropCanvas = document.createElement('canvas')
        const minX = Math.max(0, bounds.minX - inset)
        const minY = Math.max(0, bounds.minY - inset)
        const maxX = Math.min(canvas.width, bounds.maxX + inset)
        const maxY = Math.min(canvas.height, bounds.maxY + inset)
        cropCanvas.width = maxX - minX
        cropCanvas.height = maxY - minY
        const ctx = cropCanvas.getContext('2d')!
        ctx.drawImage(canvas, minX, minY, cropCanvas.width, cropCanvas.height, 0, 0, cropCanvas.width, cropCanvas.height)
        const img = iframeDoc.createElement('img')
        img.src = cropCanvas.toDataURL('image/jpeg', 0.92)
        img.style.cssText = 'display:block;width:100%;height:auto;margin:0;padding:0;'
        body.appendChild(img)
      }
      iframe.contentWindow!.focus()
      iframe.contentWindow!.print()
      setTimeout(() => {
        container.remove()
        setProcessing(false)
      }, 1000)
      toast.success('Print dialog opened — choose "Save as PDF".')
    } catch {
      setProcessing(false)
      toast.error('Cropping failed. Try another PDF.')
    }
  }, [settings.tolerance, settings.inset])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read and processed in this tab — nothing is uploaded." />
      {input}
      <div className="space-y-2">
        <Button onClick={pick} variant="outline" className="min-h-11 w-full sm:w-auto">
          {file ? file.name : 'Choose a PDF'}
        </Button>
      </div>
      {file && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tolerance">White tolerance: {Math.round(settings.tolerance * 100)}%</Label>
            <Slider
              id="tolerance"
              min={0}
              max={0.5}
              step={0.01}
              value={[settings.tolerance]}
              onValueChange={(v) => set({ tolerance: v[0] })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="inset">Inset: {settings.inset}px</Label>
            <Slider
              id="inset"
              min={0}
              max={20}
              step={1}
              value={[settings.inset]}
              onValueChange={(v) => set({ inset: v[0] })}
              className="min-h-11"
            />
          </div>
          {preview && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Preview (first page)</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Cropped preview" className="max-w-full rounded-md border border-border" />
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleCrop} disabled={processing} className="min-h-11 flex-1">
              {processing ? 'Cropping…' : 'Crop & print'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
