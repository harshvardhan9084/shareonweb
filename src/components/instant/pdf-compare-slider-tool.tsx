'use client'

// PDF Compare Slider — renders two PDFs as canvases and lets you visually diff
// them with a draggable split slider. Runs entirely in this tab; no uploads.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { direction: 'horizontal' as 'horizontal' | 'vertical', zoom: 100, autoPage: false }

type PdfDoc = { name: string; pageCount: number; renderPage: (page: number, scale: number) => Promise<HTMLCanvasElement> }

function loadPdf(data: ArrayBuffer): Promise<PdfDoc> {
  return (globalThis as any).pdfjsLib.getDocument({ data }).promise.then(async (pdf: any) => ({
    name: 'pdf',
    pageCount: pdf.numPages,
    renderPage: async (pageNum: number, scale: number) => {
      const page = await pdf.getPage(pageNum)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      const ctx = canvas.getContext('2d')!
      await page.render({ canvasContext: ctx, viewport }).promise
      return canvas
    },
  }))
}

export function PdfCompareSliderTool() {
  const [settings, set] = useToolSettings('pdf-compare-slider', DEFAULTS)
  const [leftPdf, setLeftPdf] = useState<PdfDoc | null>(null)
  const [rightPdf, setRightPdf] = useState<PdfDoc | null>(null)
  const [page, setPage] = useState(1)
  const [split, setSplit] = useState(50)
  const [leftCanvas, setLeftCanvas] = useState<HTMLCanvasElement | null>(null)
  const [rightCanvas, setRightCanvas] = useState<HTMLCanvasElement | null>(null)
  const [dragging, setDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const renderPdfPage = useCallback(async (doc: PdfDoc, pageNum: number, scale: number) => {
    return doc.renderPage(pageNum, scale)
  }, [])

  useEffect(() => {
    if (!leftPdf) { setLeftCanvas(null); return }
    const clamped = Math.min(page, leftPdf.pageCount)
    renderPdfPage(leftPdf, clamped, settings.zoom / 100).then(setLeftCanvas).catch(() => toast.error('Failed to render left PDF page.'))
  }, [leftPdf, page, settings.zoom, renderPdfPage])

  useEffect(() => {
    if (!rightPdf) { setRightCanvas(null); return }
    const clamped = Math.min(page, rightPdf.pageCount)
    renderPdfPage(rightPdf, clamped, settings.zoom / 100).then(setRightCanvas).catch(() => toast.error('Failed to render right PDF page.'))
  }, [rightPdf, page, settings.zoom, renderPdfPage])

  const handleFiles = useCallback((files: File[], side: 'left' | 'right') => {
    const file = files[0]
    if (!file || file.type !== 'application/pdf') {
      toast.error('Please choose a PDF file.')
      return
    }
    file.arrayBuffer().then((buf) => {
      loadPdf(buf).then((doc) => {
        if (side === 'left') { setLeftPdf(doc); setPage(1) }
        else setRightPdf(doc)
        toast.success(`${file.name} loaded`)
      }).catch(() => toast.error('Could not parse that PDF.'))
    }).catch(() => toast.error('Could not read that file.'))
  }, [])

  const moveSplit = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = settings.direction === 'horizontal'
      ? ((clientX - rect.left) / rect.width) * 100
      : ((clientY - rect.top) / rect.height) * 100
    setSplit(Math.min(95, Math.max(5, pct)))
  }, [settings.direction])

  const maxPages = useMemo(() => Math.max(leftPdf?.pageCount ?? 1, rightPdf?.pageCount ?? 1), [leftPdf, rightPdf])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Both PDFs are parsed and drawn in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Left PDF</Label>
          {leftPdf ? (
            <Badge variant="outline" className="w-full justify-start py-2 min-h-11">{leftPdf.name} · {leftPdf.pageCount} pages</Badge>
          ) : (
            <DropZone onFiles={(f) => handleFiles(f, 'left')} title="Drop left PDF" hint="The version you want to compare from" accept="application/pdf" multiple={false} />
          )}
        </div>
        <div className="space-y-2">
          <Label>Right PDF</Label>
          {rightPdf ? (
            <Badge variant="outline" className="w-full justify-start py-2 min-h-11">{rightPdf.name} · {rightPdf.pageCount} pages</Badge>
          ) : (
            <DropZone onFiles={(f) => handleFiles(f, 'right')} title="Drop right PDF" hint="The version you want to compare to" accept="application/pdf" multiple={false} />
          )}
        </div>
      </div>

      {leftPdf && rightPdf && (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="page-select">Page</Label>
              <Select value={String(page)} onValueChange={(v) => setPage(Number(v))}>
                <SelectTrigger id="page-select" className="min-h-11 w-28">
                  <span>{page} / {maxPages}</span>
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: maxPages }, (_, i) => i + 1).map((p) => (
                    <SelectItem key={p} value={String(p)}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 flex-1 min-w-[200px]">
              <Label>Zoom: {settings.zoom}%</Label>
              <Slider value={[settings.zoom]} min={25} max={300} step={5} onValueChange={(v) => set({ zoom: v[0] })} className="min-h-11" />
            </div>
            <div className="flex items-center gap-2 pb-1">
              <Label htmlFor="dir-switch">Vertical split</Label>
              <Switch id="dir-switch" checked={settings.direction === 'vertical'} onCheckedChange={(c) => set({ direction: c ? 'vertical' : 'horizontal' })} />
            </div>
          </div>

          <div
            ref={containerRef}
            className={cn('relative overflow-hidden rounded-lg border border-border bg-background touch-none select-none', settings.direction === 'horizontal' ? 'h-[420px]' : 'h-[560px]')}
            onPointerDown={(e) => { setDragging(true); moveSplit(e.clientX, e.clientY); (e.target as HTMLElement).setPointerCapture?.(e.pointerId) }}
            onPointerMove={(e) => dragging && moveSplit(e.clientX, e.clientY)}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          >
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
              {leftCanvas && <img src={leftCanvas.toDataURL()} alt="Left PDF page" className="max-w-full max-h-full object-contain" />}
            </div>
            <div className={cn('absolute bg-background/95 overflow-hidden', settings.direction === 'horizontal' ? 'inset-y-0' : 'inset-x-0')} style={settings.direction === 'horizontal' ? { left: `${split}%`, width: `${100 - split}%` } : { top: `${split}%`, height: `${100 - split}%` }}>
              <div className="w-full h-full flex items-center justify-center overflow-hidden">
                {rightCanvas && <img src={rightCanvas.toDataURL()} alt="Right PDF page" className="max-w-full max-h-full object-contain" />}
              </div>
            </div>
            <div
              role="separator"
              aria-orientation={settings.direction === 'horizontal' ? 'vertical' : 'horizontal'}
              className={cn('absolute z-10 bg-primary cursor-ew-resize', settings.direction === 'horizontal' ? 'top-0 bottom-0 w-1 -translate-x-1/2' : 'left-0 right-0 h-1 -translate-y-1/2 cursor-ns-resize')}
              style={settings.direction === 'horizontal' ? { left: `${split}%` } : { top: `${split}%` }}
            >
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}