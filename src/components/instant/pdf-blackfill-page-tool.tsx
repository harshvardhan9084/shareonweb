'use client'

// Blackfill Page — replaces selected page ranges in a PDF with solid black pages.
// Renders thumbnails client-side, lets the user pick a contiguous range, and
// outputs a new PDF with those pages blacked out. All local.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useFilePick, DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, rgb } from 'pdf-lib'
import { cn } from '@/lib/utils'

const DEFAULTS = { paperSize: 'a4' }

export function PdfBlackfillPageTool() {
  const [settings, set] = useToolSettings('pdf-blackfill-page', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [thumbnails, setThumbnails] = useState<{ url: string; width: number; height: number }[]>([])
  const [startPage, setStartPage] = useState<number | null>(null)
  const [endPage, setEndPage] = useState<number | null>(null)
  const [processing, setProcessing] = useState(false)

  const { pick, input } = useFilePick('application/pdf', false, false, async (files) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    setStartPage(null)
    setEndPage(null)
    try {
      const arrayBuffer = await f.arrayBuffer()
      const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
      setPageCount(pdf.getPageCount())
      await renderThumbnails(pdf)
    } catch {
      toast.error('Could not read that PDF.')
      setPageCount(0)
      setThumbnails([])
    }
  })

  const renderThumbnails = async (pdf: PDFDocument) => {
    const thumbs: { url: string; width: number; height: number }[] = []
    const total = pdf.getPageCount()
    for (let i = 0; i < total; i++) {
      const page = pdf.getPage(i)
      const { width, height } = page.getSize()
      const scale = Math.min(120 / width, 120 / height)
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(width * scale)
      canvas.height = Math.floor(height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) continue
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      const viewport = { width: canvas.width, height: canvas.height, scale, offsetX: 0, offsetY: 0 } as any
      const renderTask = (pdf as any).getPage(i).render({ canvasContext: ctx, viewport })
      await renderTask.promise
      thumbs.push({ url: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height })
    }
    setThumbnails(thumbs)
  }

  const handleThumbClick = (idx: number) => {
    if (startPage === null || endPage !== null) {
      setStartPage(idx)
      setEndPage(null)
    } else {
      if (idx >= startPage) {
        setEndPage(idx)
      } else {
        setEndPage(startPage)
        setStartPage(idx)
      }
    }
  }

  const isBlacked = (idx: number) => startPage !== null && endPage !== null && idx >= startPage && idx <= endPage

  const run = useCallback(async () => {
    if (!file) {
      toast.error('Pick a PDF first.')
      return
    }
    if (startPage === null || endPage === null) {
      toast.error('Select a page range first.')
      return
    }
    setProcessing(true)
    try {
      const arrayBuffer = await file.arrayBuffer()
      const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
      const total = pdf.getPageCount()
      if (total === 0) {
        toast.error('That PDF has no pages.')
        return
      }
      let blackPageCount = 0
      for (let i = endPage; i >= startPage; i--) {
        const page = pdf.getPage(i)
        const { width, height } = page.getSize()
        const black = pdf.addPage([width, height])
        black.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0, 0, 0) })
        pdf.removePage(i)
        blackPageCount++
      }
      const bytes = await pdf.save()
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      const base = file.name.replace(/\.pdf$/i, '') || 'document'
      downloadBlob(blob, `${base}-blackfill.pdf`)
      toast.success(`Blacked out ${blackPageCount} page${blackPageCount === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Failed to process the PDF.')
    } finally {
      setProcessing(false)
    }
  }, [file, startPage, endPage])

  const clearSelection = () => {
    setStartPage(null)
    setEndPage(null)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The PDF is processed in this tab with pdf-lib — nothing is uploaded." />
      {input}
      {!file && (
        <DropZone
          onFiles={(files) => { const f = files[0]; if (f) { setFile(f); (async () => { try { const buf = await f.arrayBuffer(); const pdf = await PDFDocument.load(buf, { ignoreEncryption: true }); setPageCount(pdf.getPageCount()); await renderThumbnails(pdf) } catch { toast.error('Could not read that PDF.'); setPageCount(0); setThumbnails([]) } })() } }}
          title="Drop your PDF here"
          hint="or click to browse — pages are rendered locally"
          accept="application/pdf"
        />
      )}
      {file && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={pick}>
              Choose another PDF
            </Button>
            <span className="text-sm text-muted-foreground">{file.name} • {pageCount} page{pageCount === 1 ? '' : 's'}</span>
          </div>
          {pageCount > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Select a contiguous range</Label>
                <Button variant="ghost" size="sm" className="min-h-11 text-xs" onClick={clearSelection}>
                  Clear selection
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                {thumbnails.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleThumbClick(idx)}
                    className={cn(
                      'relative flex min-h-11 items-center justify-center rounded-md border p-1 transition-colors',
                      startPage === idx || endPage === idx ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                    )}
                    aria-label={`Page ${idx + 1}`}
                  >
                    <img src={t.url} alt={`Page ${idx + 1}`} className="max-h-24 w-auto rounded-sm" />
                    {isBlacked(idx) && (
                      <div className="absolute inset-0 rounded-md bg-black">
                        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] font-medium text-white">{idx + 1}</span>
                      </div>
                    )}
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded bg-black/60 px-1 text-[10px] text-white">
                      {idx + 1}
                    </span>
                  </button>
                ))}
              </div>
              {startPage !== null && endPage !== null && (
                <p className="text-sm text-muted-foreground">
                  Blacking out pages {startPage + 1}–{endPage + 1}.
                </p>
              )}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="paper-size">New page size</Label>
            <Select value={settings.paperSize} onValueChange={(v) => set({ paperSize: v })}>
              <SelectTrigger id="paper-size" className="min-h-11 w-full sm:w-48">
                <SelectValue placeholder="Paper size" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a4">A4 (same as original)</SelectItem>
                <SelectItem value="original">Match original page size</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={run} disabled={processing || startPage === null || endPage === null} className="min-h-11">
              {processing ? 'Processing…' : 'Download blackfilled PDF'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
