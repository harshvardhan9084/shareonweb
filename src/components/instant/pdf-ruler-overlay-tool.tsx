'use client'

// PDF Ruler Overlay — load a PDF, overlay a grid on its canvas preview,
// and click-drag to measure rectangles in points and inches. All rendering
// happens locally via PDF.js in the browser; nothing leaves this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { gridVisible: true }

const PDFJS_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'

let pdfjsLib: any = null

async function loadPdfJs(): Promise<any> {
  if (pdfjsLib) return pdfjsLib
  const script = document.createElement('script')
  script.src = PDFJS_SRC
  document.head.appendChild(script)
  await new Promise<void>((resolve, reject) => {
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load PDF.js'))
  })
  pdfjsLib = (window as any).pdfjsLib
  if (!pdfjsLib) throw new Error('PDF.js unavailable')
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
  return pdfjsLib
}

export function PdfRulerOverlayTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pdfDoc, setPdfDoc] = useState<any>(null)
  const [pageNum, setPageNum] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [gridVisible, setGridVisible] = useState(true)
  const [measure, setMeasure] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const dragRef = useRef<{ startX: number; startY: number; rect: DOMRect } | null>(null)
  const [settings, set] = useToolSettings('pdf-ruler-overlay', DEFAULTS)

  const renderPage = useCallback(async (doc: any, num: number) => {
    const page = await doc.getPage(num)
    const viewport = page.getViewport({ scale: 1.5 })
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    await page.render({ canvasContext: ctx, viewport }).promise
  }, [])

  const loadPdf = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('Please pick a PDF file first.')
      return
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('That file is not a PDF.')
      return
    }
    try {
      const lib = await loadPdfJs()
      const buf = await file.arrayBuffer()
      const doc = await lib.getDocument({ data: buf }).promise
      setPdfDoc(doc)
      setTotalPages(doc.numPages)
      setPageNum(1)
      setMeasure(null)
      set({ gridVisible: true })
      await renderPage(doc, 1)
      toast.success('PDF loaded — drag to measure.')
    } catch {
      toast.error('Could not read that PDF.')
    }
  }, [renderPage, set])

  const { pick, input } = useFilePick('.pdf', false, false, loadPdf)

  const drawGrid = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const step = 24 // 1/6 inch at 144 DPI render scale
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.25)'
    ctx.lineWidth = 0.5
    for (let x = 0; x < canvas.width; x += step) {
      ctx.beginPath()
      ctx.moveTo(x + 0.5, 0)
      ctx.lineTo(x + 0.5, canvas.height)
      ctx.stroke()
    }
    for (let y = 0; y < canvas.height; y += step) {
      ctx.beginPath()
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(canvas.width, y + 0.5)
      ctx.stroke()
    }
    // Major lines every inch
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)'
    ctx.lineWidth = 1
    const inch = step * 6
    for (let x = 0; x < canvas.width; x += inch) {
      ctx.beginPath()
      ctx.moveTo(x + 0.5, 0)
      ctx.lineTo(x + 0.5, canvas.height)
      ctx.stroke()
    }
    for (let y = 0; y < canvas.height; y += inch) {
      ctx.beginPath()
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(canvas.width, y + 0.5)
      ctx.stroke()
    }
    if (measure) {
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 2
      ctx.strokeRect(measure.x, measure.y, measure.w, measure.h)
    }
  }, [measure])

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    dragRef.current = { startX: e.clientX - rect.left, startY: e.clientY - rect.top, rect }
    canvas.setPointerCapture(e.pointerId)
  }, [])

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current
    const canvas = canvasRef.current
    if (!drag || !canvas) return
    const rect = drag.rect
    const x = Math.min(drag.startX, e.clientX - rect.left)
    const y = Math.min(drag.startY, e.clientY - rect.top)
    const w = Math.abs(e.clientX - rect.left - drag.startX)
    const h = Math.abs(e.clientY - rect.top - drag.startY)
    setMeasure({ x, y, w, h })
    drawGrid()
  }, [drawGrid])

  const onPointerUp = useCallback(() => {
    dragRef.current = null
  }, [])

  const goToPage = useCallback(async (num: number) => {
    if (!pdfDoc || num < 1 || num > totalPages) return
    setPageNum(num)
    setMeasure(null)
    await renderPage(pdfDoc, num)
    drawGrid()
  }, [pdfDoc, totalPages, renderPage, drawGrid])

  const toggleGrid = useCallback(() => {
    setGridVisible((v) => {
      const next = !v
      set({ gridVisible: next })
      if (next) drawGrid()
      else {
        const canvas = canvasRef.current
        if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
      }
      return next
    })
  }, [drawGrid, set])

  const pointsPerPx = 72 / 1.5

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab. Nothing is uploaded." />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={pick} className="min-h-11">Load PDF</Button>
        {input}
        {pdfDoc && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={pageNum <= 1}
              onClick={() => goToPage(pageNum - 1)}
            >
              Prev
            </Button>
            <span className="text-sm text-muted-foreground">
              {pageNum} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={pageNum >= totalPages}
              onClick={() => goToPage(pageNum + 1)}
            >
              Next
            </Button>
          </div>
        )}
        {pdfDoc && (
          <div className="flex items-center gap-2">
            <Switch
              id="grid-toggle"
              checked={settings.gridVisible}
              onCheckedChange={toggleGrid}
            />
            <Label htmlFor="grid-toggle" className="text-sm">Grid</Label>
          </div>
        )}
      </div>
      {pdfDoc && (
        <div className="relative overflow-auto rounded-lg border">
          <canvas
            ref={canvasRef}
            className="block max-w-full h-auto cursor-crosshair"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          />
        </div>
      )}
      {measure && pdfDoc && (
        <div className="rounded-md border bg-background p-3 text-sm">
          <p className="font-medium">Measurement</p>
          <p className="text-muted-foreground">
            Width: {(measure.w * pointsPerPx).toFixed(1)} pt ({((measure.w * pointsPerPx) / 72).toFixed(2)} in)
          </p>
          <p className="text-muted-foreground">
            Height: {(measure.h * pointsPerPx).toFixed(1)} pt ({((measure.h * pointsPerPx) / 72).toFixed(2)} in)
          </p>
          <p className="text-muted-foreground">
            X: {(measure.x * pointsPerPx).toFixed(1)} pt, Y: {(measure.y * pointsPerPx).toFixed(1)} pt
          </p>
        </div>
      )}
      {!pdfDoc && (
        <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
          Load a PDF to start measuring. Click and drag on the page to draw a rectangle.
        </div>
      )}
    </div>
  )
}
