'use client'

// Reorder PDF Pages — reorder pages via drag-and-drop or a number list.
// Uses pdf-lib entirely in the browser; the file never leaves this device.

import { useCallback, useEffect, useState } from 'react'
import { Download, GripVertical, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfPageReorderTool() {
  const [pages, setPages] = useState<Uint8Array[]>([])
  const [fileName, setFileName] = useState('')
  const [orderInput, setOrderInput] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [settings, setSettings] = useToolSettings('pdf-page-reorder', { orderType: 'drag' })

  const handleFile = useCallback(async (file: File) => {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const pdf = await PDFDocument.load(bytes)
      const pageCount = pdf.getPageCount()
      if (pageCount < 2) {
        toast.error('This PDF has fewer than 2 pages.')
        return
      }
      const pageBytes: Uint8Array[] = []
      for (let i = 0; i < pageCount; i++) {
        const newPdf = await PDFDocument.create()
        const [copied] = await newPdf.copyPages(pdf, [i])
        newPdf.addPage(copied)
        pageBytes.push(await newPdf.save())
      }
      setPages(pageBytes)
      setFileName(file.name)
      setOrderInput(Array.from({ length: pageCount }, (_, i) => i + 1).join(','))
    } catch {
      toast.error('Could not read that PDF file.')
    }
  }, [])

  const reorder = useCallback((newOrder: number[]) => {
    setPages((prev) => {
      const next = newOrder.map((i) => prev[i - 1]).filter(Boolean)
      if (next.length !== prev.length) return prev
      return next
    })
  }, [])

  const movePage = useCallback((from: number, to: number) => {
    setPages((prev) => {
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      setOrderInput(next.map((_, i) => i + 1).join(','))
      return next
    })
  }, [])

  const applyOrder = useCallback(() => {
    const nums = orderInput.split(',').map((s) => parseInt(s.trim(), 10))
    if (nums.some((n) => isNaN(n) || n < 1 || n > pages.length)) {
      toast.error('Enter valid page numbers, e.g. 3,1,2,4')
      return
    }
    if (new Set(nums).size !== nums.length) {
      toast.error('Each page number can appear only once.')
      return
    }
    reorder(nums)
  }, [orderInput, pages.length, reorder])

  const download = useCallback(async () => {
    if (pages.length < 2) return
    const pdf = await PDFDocument.create()
    for (const pageBytes of pages) {
      const src = await PDFDocument.load(pageBytes)
      const [copied] = await pdf.copyPages(src, [0])
      pdf.addPage(copied)
    }
    const out = await pdf.save()
    downloadBlob(new Blob([out], { type: 'application/pdf' }), safeFilename(fileName.replace(/\.pdf$/i, '') + '-reordered.pdf'))
  }, [pages, fileName])

  useEffect(() => {
    if (pages.length > 0 && settings.orderType === 'list') {
      setOrderInput(pages.map((_, i) => i + 1).join(','))
    }
  }, [pages.length, settings.orderType])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      {pages.length === 0 ? (
        <DropZone onFile={handleFile} accept="application/pdf" label="Drop a PDF here to reorder its pages" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => setPages([])}>
              <Trash2 className="mr-2 h-4 w-4" /> New PDF
            </Button>
            <Button className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" /> Download Reordered PDF
            </Button>
          </div>
          <div className="space-y-2">
            <Label htmlFor="order-list">Page order (comma separated)</Label>
            <div className="flex gap-2">
              <Input
                id="order-list"
                value={orderInput}
                onChange={(e) => setOrderInput(e.target.value)}
                className="min-h-11 flex-1"
                placeholder="e.g. 3,1,2,4"
              />
              <Button variant="outline" className="min-h-11" onClick={applyOrder}>
                Apply
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pages.map((_, index) => (
              <div
                key={index}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== index) movePage(dragIndex, index)
                  setDragIndex(null)
                }}
                className="relative flex aspect-[3/4] cursor-grab items-center justify-center rounded-md border border-border bg-background p-2"
              >
                <span className="absolute left-1 top-1 rounded bg-background/80 px-1.5 py-0.5 text-xs text-muted-foreground">
                  {index + 1}
                </span>
                <GripVertical className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Page {index + 1}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}