'use client'

// Comic Panel Crop — crop panels from comic/manga PDFs on-device.
// Uses PDF.js via dynamic import and Canvas to render pages and export panels.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { zoom: 100 }

interface PanelRect { x: number; y: number; w: number; h: number }
interface PagePanel { pageIndex: number; rect: PanelRect }
interface PDFPageInfo { num: number; width: number; height: number }
interface PDFDocRef { numPages: number; getPage: (n: number) => Promise<any> }

export function PdfComicPanelCropTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocRef | null>(null)
  const [pageInfo, setPageInfo] = useState<PDFPageInfo | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [panels, setPanels] = useState<PagePanel[]>([])
  const [dragging, setDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [dragCur, setDragCur] = useState({ x: 0, y: 0 })
  const [exporting, setExporting] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const previewWrapRef = useRef<HTMLDivElement>(null)
  const [settings, set] = useToolSettings('pdf-comic-panel-crop', DEFAULTS)

  const loadPdf = useCallback(async (f: File) => {
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('That file is not a PDF.')
      return
    }
    try {
      const pdfjs = await import('pdfjs-dist')
      const worker = await import('pdfjs-dist/build/pdf.worker.mjs')
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default
      const buf = await f.arrayBuffer()
      const doc = await pdfjs.getDocument({ data: buf }).promise
      setPdfDoc(doc as unknown as PDFDocRef)
      setFile(f)
      setPanels([])
      setCurrentPage(1)
      const p = await doc.getPage(1)
      const vp = p.getViewport({ scale: 1 })
      setPageInfo({ num: 1, width: vp.width, height: vp.height })
    } catch {
      toast.error('Could not read that PDF.')
    }
  }, [])

  const renderPage = useCallback(async (doc: PDFDocRef, pageNum: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const page = await doc.getPage(pageNum)
    const scale = settings.zoom / 100
    const viewport = page.getViewport({ scale })
    const dpr = window.devicePixelRatio || 1
    canvas.width = viewport.width * dpr
    canvas.height = viewport.height * dpr
    canvas.style.width = `${viewport.width}px`
    canvas.style.height = `${viewport.height}px`
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    await page.render({ canvasContext: ctx, viewport }).promise
    setPageInfo({ num: pageNum, width: viewport.width, height: viewport.height })
  }, [settings.zoom])

  useEffect(() => {
    if (pdfDoc) renderPage(pdfDoc, currentPage)
  }, [pdfDoc, currentPage, renderPage])

  const getCanvasPos = (e: React.MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    setDragging(true)
    const p = getCanvasPos(e)
    setDragStart(p)
    setDragCur(p)
  }

  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return
    setDragCur(getCanvasPos(e))
  }

  const onMouseUp = () => {
    if (!dragging) return
    setDragging(false)
    const x = Math.min(dragStart.x, dragCur.x)
    const y = Math.min(dragStart.y, dragCur.y)
    const w = Math.abs(dragCur.x - dragStart.x)
    const h = Math.abs(dragCur.y - dragStart.y)
    if (w < 10 || h < 10) return
    setPanels((prev) => [...prev, { pageIndex: currentPage - 1, rect: { x, y, w, h } }])
  }

  const removePanel = (idx: number) => {
    setPanels((prev) => prev.filter((_, i) => i !== idx))
  }

  const exportPdf = async () => {
    if (!pdfDoc || panels.length === 0) return
    setExporting(true)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const out = await PDFDocument.create()
      for (const panel of panels) {
        const srcPage = await pdfDoc.getPage(panel.pageIndex + 1)
        const vp = srcPage.getViewport({ scale: 1 })
        const scaleX = vp.width / (pageInfo?.width ?? 1)
        const scaleY = vp.height / (pageInfo?.height ?? 1)
        const x = panel.rect.x * scaleX
        const y = panel.rect.y * scaleY
        const w = panel.rect.w * scaleX
        const h = panel.rect.h * scaleY
        const newPage = out.addPage([w, h])
        const embed = await out.embedPage(srcPage)
        newPage.drawPage(embed, { x: -x, y: -(vp.height - y - h), width: vp.width, height: vp.height })
      }
      const bytes = await out.save()
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'comic-panels.pdf')
      toast.success('Exported panels to PDF.')
    } catch {
      toast.error('Export failed.')
    } finally {
      setExporting(false)
    }
  }

  const dragRect = {
    x: Math.min(dragStart.x, dragCur.x),
    y: Math.min(dragStart.y, dragCur.y),
    w: Math.abs(dragCur.x - dragStart.x),
    h: Math.abs(dragCur.y - dragStart.y),
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="pdf-upload">PDF file</Label>
        <input
          id="pdf-upload"
          type="file"
          accept="application/pdf"
          className="block min-h-11 w-full cursor-pointer rounded-md border border-border bg-background text-sm file:mr-4 file:border-0 file:bg-muted file:px-4 file:py-2 file:text-sm file:font-medium"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) loadPdf(f)
          }}
        />
      </div>

      {pdfDoc && pageInfo && (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Prev
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {currentPage} / {pdfDoc.numPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => setCurrentPage((p) => Math.min(pdfDoc.numPages, p + 1))}
                disabled={currentPage === pdfDoc.numPages}
              >
                Next
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="zoom-slider" className="text-sm">Zoom</Label>
              <Slider
                id="zoom-slider"
                min={50}
                max={200}
                step={10}
                value={[settings.zoom]}
                onValueChange={(v) => set({ zoom: v[0] })}
                className="w-32"
              />
              <span className="text-sm text-muted-foreground">{settings.zoom}%</span>
            </div>
          </div>

          <div className="relative overflow-auto rounded-md border border-border p-2" ref={previewWrapRef}>
            <canvas
              ref={canvasRef}
              className="max-w-none cursor-crosshair touch-none"
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={onMouseUp}
              onMouseLeave={onMouseUp}
            />
            {panels
              .filter((p) => p.pageIndex === currentPage - 1)
              .map((p, i) => (
                <div
                  key={`${p.pageIndex}-${i}`}
                  className="absolute border-2 border-primary bg-primary/10"
                  style={{ left: p.rect.x, top: p.rect.y, width: p.rect.w, height: p.rect.h }}
                  onClick={() => removePanel(i)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Remove panel ${i + 1}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') removePanel(i)
                  }}
                />
              ))}
            {dragging && dragRect.w > 0 && dragRect.h > 0 && (
              <div
                className="pointer-events-none absolute border-2 border-dashed border-primary bg-primary/10"
                style={{ left: dragRect.x, top: dragRect.y, width: dragRect.w, height: dragRect.h }}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={exportPdf}
              disabled={panels.length === 0 || exporting}
              className="min-h-11"
            >
              {exporting ? 'Exporting…' : `Export ${panels.length} panel${panels.length === 1 ? '' : 's'}`}
            </Button>
            {panels.length > 0 && (
              <Button variant="outline" className="min-h-11" onClick={() => setPanels([])}>
                Clear all
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  )
}