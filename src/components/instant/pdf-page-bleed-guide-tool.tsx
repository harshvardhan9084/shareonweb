'use client'

// PDF Bleed Guide — renders a PDF page over print guides (bleed, trim, safety)
// and reports margins in mm. Fully on-device using PDF.js and Canvas.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { size: 'A4', showBleed: true, showTrim: true, showSafety: true }

const SIZES: Record<string, { w: number; h: number; label: string }> = {
  A4: { w: 210, h: 297, label: 'A4' },
  Letter: { w: 216, h: 279, label: 'Letter' },
  A3: { w: 297, h: 420, label: 'A3' },
  A5: { w: 148, h: 210, label: 'A5' },
}

const BLEED_MM = 3
const SAFETY_MM = 5

export function PdfPageBleedGuideTool() {
  const [settings, set] = useToolSettings('pdf-page-bleed-guide', DEFAULTS)
  const [pdfDoc, setPdfDoc] = useState<any>(null)
  const [pageNum, setPageNum] = useState(1)
  const [pageCount, setPageCount] = useState(0)
  const [pageImage, setPageImage] = useState<string | null>(null)
  const [pageSize, setPageSize] = useState<{ w: number; h: number } | null>(null)
  const [scale, setScale] = useState(1)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const renderPage = useCallback(async (doc: any, num: number) => {
    if (!doc) return
    const page = await doc.getPage(num)
    const viewport = page.getViewport({ scale: 1 })
    const targetScale = 150 / Math.max(viewport.width, viewport.height)
    const scaled = page.getViewport({ scale: targetScale })
    const canvas = document.createElement('canvas')
    canvas.width = scaled.width
    canvas.height = scaled.height
    const ctx = canvas.getContext('2d')!
    await page.render({ canvasContext: ctx, viewport: scaled }).promise
    setPageImage(canvas.toDataURL('image/png'))
    setPageSize({ w: viewport.width, h: viewport.height })
  }, [])

  const loadPdf = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const buf = new Uint8Array(await file.arrayBuffer())
      const pdfjsLib = await import('pdfjs-dist')
      const doc = await pdfjsLib.getDocument({ data: buf }).promise
      setPdfDoc(doc)
      setPageCount(doc.numPages)
      setPageNum(1)
      await renderPage(doc, 1)
    } catch {
      toast.error('Could not read this PDF file.')
    }
  }, [renderPage])

  const handlePageChange = useCallback((v: string) => {
    const n = parseInt(v, 10)
    if (!n || n < 1 || n > pageCount) return
    setPageNum(n)
    renderPage(pdfDoc, n)
  }, [pdfDoc, pageCount, renderPage])

  const drawGuides = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !pageImage) return
    const ctx = canvas.getContext('2d')!
    const size = SIZES[settings.size]
    const scaleFactor = 400 / size.w
    const pw = (pageSize?.w ?? 0) * scaleFactor
    const ph = (pageSize?.h ?? 0) * scaleFactor
    canvas.width = Math.max(size.w * scaleFactor + BLEED_MM * scaleFactor * 2, pw + 20)
    canvas.height = Math.max(size.h * scaleFactor + BLEED_MM * scaleFactor * 2, ph + 20)
    ctx.fillStyle = '#f5f5f4'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const x0 = (canvas.width - pw) / 2
    const y0 = (canvas.height - ph) / 2

    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, x0, y0, pw, ph)

      const bx = (canvas.width - size.w * scaleFactor) / 2
      const by = (canvas.height - size.h * scaleFactor) / 2
      const bw = size.w * scaleFactor
      const bh = size.h * scaleFactor
      const bleed = BLEED_MM * scaleFactor
      const safety = SAFETY_MM * scaleFactor

      if (settings.showBleed) {
        ctx.strokeStyle = '#ef4444'
        ctx.setLineDash([6, 4])
        ctx.strokeRect(bx - bleed, by - bleed, bw + bleed * 2, bh + bleed * 2)
      }
      if (settings.showTrim) {
        ctx.strokeStyle = '#3b82f6'
        ctx.setLineDash([])
        ctx.strokeRect(bx, by, bw, bh)
      }
      if (settings.showSafety) {
        ctx.strokeStyle = '#22c55e'
        ctx.setLineDash([4, 4])
        ctx.strokeRect(bx + safety, by + safety, bw - safety * 2, bh - safety * 2)
      }

      const mmPerPx = 1 / scaleFactor
      const marginLeft = Math.max((bx - x0) * mmPerPx, 0)
      const marginRight = Math.max((x0 + pw - (bx + bw)) * mmPerPx, 0)
      const marginTop = Math.max((by - y0) * mmPerPx, 0)
      const marginBottom = Math.max((y0 + ph - (by + bh)) * mmPerPx, 0)

      setScale(Math.max(marginLeft, marginRight, marginTop, marginBottom))
    }
    img.src = pageImage
  }, [pageImage, pageSize, settings])

  const exportPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'bleed-guide.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />

      {!pdfDoc ? (
        <DropZone
          onFiles={loadPdf}
          title="Drop a PDF here"
          hint="Pick a file to preview its bleed guides"
          accept="application/pdf"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="page-select">Page</Label>
              <Select value={String(pageNum)} onValueChange={handlePageChange}>
                <SelectTrigger id="page-select" className="min-h-11 w-28">
                  <SelectValue placeholder="Page" />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                    <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="size-select">Print size</Label>
              <Select value={settings.size} onValueChange={(v) => set({ size: v })}>
                <SelectTrigger id="size-select" className="min-h-11 w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(SIZES).map((k) => (
                    <SelectItem key={k} value={k}>{SIZES[k].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={settings.showBleed ? 'default' : 'outline'}
              className="min-h-11"
              onClick={() => set({ showBleed: !settings.showBleed })}
            >
              Bleed
            </Button>
            <Button
              variant={settings.showTrim ? 'default' : 'outline'}
              className="min-h-11"
              onClick={() => set({ showTrim: !settings.showTrim })}
            >
              Trim
            </Button>
            <Button
              variant={settings.showSafety ? 'default' : 'outline'}
              className="min-h-11"
              onClick={() => set({ showSafety: !settings.showSafety })}
            >
              Safety
            </Button>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <canvas ref={canvasRef} className="mx-auto max-w-full rounded-md" />
          </div>

          {scale > 0 && (
            <div className="rounded-md border p-3 text-sm">
              <span className="font-medium">Required margin:</span>{' '}
              <span className="text-muted-foreground">{scale.toFixed(1)} mm per side</span>
            </div>
          )}

          {scale < BLEED_MM && (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              This page has no bleed. It may need to be scaled up by{' '}
              <span className="font-medium">{(BLEED_MM / Math.max(scale, 0.1)).toFixed(2)}×</span> to fit a print template.
            </div>
          )}

          <div className="flex gap-2">
            <Button onClick={drawGuides} className="min-h-11 flex-1 sm:flex-none">
              Refresh preview
            </Button>
            <Button onClick={exportPng} variant="outline" className="min-h-11 flex-1 sm:flex-none">
              Export PNG
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
