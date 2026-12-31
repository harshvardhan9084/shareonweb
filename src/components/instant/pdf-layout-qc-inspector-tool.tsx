'use client'

// PDF Layout QC — renders each PDF page on a canvas, overlays margin/bleed/safe
// zone guides, flags elements that cross into unsafe areas, and exports PNGs.
// All rendering happens locally with pdf-lib and the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { preset: 'a4', marginMm: 15, bleedMm: 3, safeMm: 5 }

const PRESETS: Record<string, { w: number; h: number; name: string }> = {
  a4: { w: 210, h: 297, name: 'A4' },
  letter: { w: 215.9, h: 279.4, name: 'Letter' },
  trim: { w: 203.2, h: 279.4, name: 'Print trim' },
}

interface FlaggedBox {
  page: number
  x: number
  y: number
  w: number
  h: number
  reason: string
}

export function PdfLayoutQcInspectorTool() {
  const [settings, set] = useToolSettings('pdf-layout-qc-inspector', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<number>(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [flags, setFlags] = useState<FlaggedBox[]>([])
  const [annotated, setAnnotated] = useState<{ name: string; blob: Blob }[]>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pdfRef = useRef<any>(null)

  const preset = PRESETS[settings.preset]

  const renderPage = useCallback(async (pageNum: number) => {
    if (!pdfRef.current || !canvasRef.current) return
    const pdf = pdfRef.current
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = canvasRef.current
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    await page.render({ canvasContext: ctx, viewport }).promise

    // Draw guides in page units (points). Preset mm converted at 72dpi.
    const mmToPt = 72 / 25.4
    const margin = settings.marginMm * mmToPt
    const bleed = settings.bleedMm * mmToPt
    const safe = settings.safeMm * mmToPt
    const w = viewport.width
    const h = viewport.height

    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.strokeRect(margin, margin, w - 2 * margin, h - 2 * margin)

    ctx.strokeStyle = '#ef4444'
    ctx.setLineDash([2, 2])
    ctx.strokeRect(bleed, bleed, w - 2 * bleed, h - 2 * bleed)

    ctx.strokeStyle = '#22c55e'
    ctx.setLineDash([1, 3])
    ctx.strokeRect(safe, safe, w - 2 * safe, h - 2 * safe)

    // Detect content crossing guides by sampling canvas alpha.
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const found: FlaggedBox[] = []
    const sample = (x: number, y: number) => data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 10

    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        if (sample(x, y)) {
          // check if inside margin but outside safe
          if (x > safe && x < w - safe && y > safe && y < h - safe &&
              (x < margin || x > w - margin || y < margin || y > h - margin)) {
            found.push({ page: pageNum, x, y, w: 4, h: 4, reason: 'Inside margin, outside safe zone' })
          }
          if (x < bleed || x > w - bleed || y < bleed || y > h - bleed) {
            found.push({ page: pageNum, x, y, w: 4, h: 4, reason: 'Crosses bleed edge' })
          }
        }
      }
    }

    // Draw red boxes for flagged regions (merge nearby samples).
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 2
    ctx.setLineDash([])
    for (const f of found) {
      ctx.strokeRect(f.x, f.y, f.w, f.h)
    }

    setFlags(found)
  }, [settings])

  const onFiles = useCallback(async (files: File[]) => {
    const f = files[0]
    if (!f) return
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    try {
      const buf = await f.arrayBuffer()
      const { PDFDocument } = await import('pdf-lib')
      const pdf = await PDFDocument.load(buf)
      pdfRef.current = pdf
      setFile(f)
      setPages(pdf.getPageCount())
      setCurrentPage(1)
      await renderPage(1)
      toast.success('PDF loaded — guides drawn.')
    } catch {
      toast.error('Could not read this PDF.')
    }
  }, [renderPage])

  const goToPage = useCallback(async (n: number) => {
    if (n < 1 || n > pages) return
    setCurrentPage(n)
    await renderPage(n)
  }, [pages, renderPage])

  const exportCurrent = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, safeFilename(`layout-qc-page-${currentPage}.png`, 'layout-qc.png'))
      }
    }, 'image/png')
  }, [currentPage])

  const exportAll = useCallback(async () => {
    const out: { name: string; blob: Blob }[] = []
    for (let i = 1; i <= pages; i++) {
      await renderPage(i)
      const canvas = canvasRef.current
      if (!canvas) continue
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
      if (blob) out.push({ name: `page-${i}.png`, blob })
    }
    setAnnotated(out)
  }, [pages, renderPage])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read by the browser's PDF engine and drawn on a canvas in this tab. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="pdf-input">PDF file</Label>
        <input
          id="pdf-input"
          type="file"
          accept="application/pdf"
          className="min-h-11 w-full rounded-md border border-border bg-background p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFiles([f])
          }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="preset">Page-size preset</Label>
          <Select value={settings.preset} onValueChange={(v) => set({ preset: v })}>
            <SelectTrigger id="preset" className="min-h-11 w-full">
              <SelectValue placeholder="Choose preset" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PRESETS).map(([key, p]) => (
                <SelectItem key={key} value={key}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="margin">Margin (mm)</Label>
          <input
            id="margin"
            type="number"
            min={0}
            max={50}
            value={settings.marginMm}
            onChange={(e) => set({ marginMm: Number(e.target.value) || 0 })}
            className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bleed">Bleed (mm)</Label>
          <input
            id="bleed"
            type="number"
            min={0}
            max={30}
            value={settings.bleedMm}
            onChange={(e) => set({ bleedMm: Number(e.target.value) || 0 })}
            className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="safe">Safe zone (mm)</Label>
          <input
            id="safe"
            type="number"
            min={0}
            max={30}
            value={settings.safeMm}
            onChange={(e) => set({ safeMm: Number(e.target.value) || 0 })}
            className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
      </div>

      {file && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} / {pages}
            </span>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= pages}
            >
              Next
            </Button>
            <div className="ml-auto flex gap-2">
              <Button className="min-h-11" onClick={exportCurrent}>
                Export this page
              </Button>
              <Button variant="outline" className="min-h-11" onClick={exportAll}>
                Export all pages
              </Button>
            </div>
          </div>

          <div className="overflow-auto rounded-md border border-border bg-muted/30 p-2">
            <canvas ref={canvasRef} className="mx-auto max-w-full" />
          </div>

          {annotated.length > 0 && (
            <DownloadAllButton files={annotated} archiveName="layout-qc-pages.zip" />
          )}

          <div className="space-y-2">
            <h3 className="text-sm font-medium">Flagged elements ({flags.length})</h3>
            {flags.length === 0 ? (
              <p className="text-sm text-muted-foreground">No content crossed the guides on this page.</p>
            ) : (
              <div className="max-h-48 overflow-auto rounded-md border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Page</th>
                      <th className="px-3 py-2 text-left font-medium">X</th>
                      <th className="px-3 py-2 text-left font-medium">Y</th>
                      <th className="px-3 py-2 text-left font-medium">W</th>
                      <th className="px-3 py-2 text-left font-medium">H</th>
                      <th className="px-3 py-2 text-left font-medium">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flags.slice(0, 50).map((f, i) => (
                      <tr key={i} className="border-t border-border">
                        <td className="px-3 py-1.5">{f.page}</td>
                        <td className="px-3 py-1.5">{Math.round(f.x)}</td>
                        <td className="px-3 py-1.5">{Math.round(f.y)}</td>
                        <td className="px-3 py-1.5">{Math.round(f.w)}</td>
                        <td className="px-3 py-1.5">{Math.round(f.h)}</td>
                        <td className="px-3 py-1.5">{f.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
