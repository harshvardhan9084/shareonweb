'use client'

// Reorder PDF Pages — lets you drag thumbnails or type a page order
// and download a new PDF with that order. All processing happens
// in the browser with pdf-lib, so no file ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { orderText: '' }

export function PdfPageReorderTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [order, setOrder] = useState<number[]>([])
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null)
  const [settings, set] = useToolSettings('pdf-page-reorder', DEFAULTS)

  const loadPdf = useCallback(async (f: File) => {
    try {
      const bytes = await f.arrayBuffer()
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const count = pdf.getPageCount()
      setPageCount(count)
      setOrder(Array.from({ length: count }, (_, i) => i + 1))
      setOutputBlob(null)
      setFile(f)
      toast.success(`Loaded ${count} pages`)
    } catch {
      toast.error('Could not read that PDF file.')
    }
  }, [])

  const applyOrder = useCallback(() => {
    if (!file) return
    const parsed = settings.orderText
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n >= 1 && n <= pageCount)
    if (parsed.length === 0) {
      toast.error('Enter a valid page order like 3,1,2.')
      return
    }
    const unique = Array.from(new Set(parsed))
    if (unique.length !== parsed.length) {
      toast.error('Page numbers must be unique.')
      return
    }
    setOrder(parsed)
    setOutputBlob(null)
  }, [file, settings.orderText, pageCount])

  const reorder = useCallback(async () => {
    if (!file) return
    try {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const newPdf = await PDFDocument.create()
      for (const pageNum of order) {
        const [copied] = await newPdf.copyPages(pdf, [pageNum - 1])
        newPdf.addPage(copied)
      }
      const outBytes = await newPdf.save()
      const blob = new Blob([outBytes as BlobPart], { type: 'application/pdf' })
      setOutputBlob(blob)
      toast.success('Reordered PDF ready to download.')
    } catch {
      toast.error('Something went wrong while reordering.')
    }
  }, [file, order])

  const orderPreview = useMemo(() => order.join(', '), [order])

  const move = useCallback((from: number, to: number) => {
    setOrder((prev) => {
      const next = [...prev]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })
    setOutputBlob(null)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab — nothing is ever uploaded." />
      <div className="space-y-2">
        <Label htmlFor="pdf-input">Choose a PDF</Label>
        <Input
          id="pdf-input"
          type="file"
          accept="application/pdf"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) loadPdf(f)
          }}
          className="min-h-11"
        />
      </div>
      {pageCount > 0 && (
        <>
          <div className="space-y-2">
            <Label htmlFor="order-text">Page order (comma-separated)</Label>
            <Textarea
              id="order-text"
              value={settings.orderText}
              onChange={(e) => set({ orderText: e.target.value })}
              placeholder="e.g. 3,1,2"
              className="min-h-11"
            />
            <Button onClick={applyOrder} variant="outline" className="min-h-11 w-full sm:w-auto">
              Apply sequence
            </Button>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Current order</Label>
              <span className="text-sm text-muted-foreground">{orderPreview}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {order.map((pageNum, idx) => (
                <div key={pageNum} className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 min-w-11"
                    onClick={() => move(idx, Math.max(0, idx - 1))}
                    aria-label={`Move page ${pageNum} left`}
                  >
                    ←
                  </Button>
                  <div className="flex h-16 w-12 flex-col items-center justify-center rounded-md border bg-background text-xs">
                    <span className="font-medium">{pageNum}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 min-w-11"
                    onClick={() => move(idx, Math.min(order.length - 1, idx + 1))}
                    aria-label={`Move page ${pageNum} right`}
                  >
                    →
                  </Button>
                </div>
              ))}
            </div>
          </div>
          <Button onClick={reorder} className="min-h-11 w-full sm:w-auto">
            Reorder PDF
          </Button>
          {outputBlob && (
            <DownloadAllButton
              files={[{ name: 'reordered.pdf', blob: outputBlob }]}
              archiveName="reordered-pdf.zip"
            />
          )}
        </>
      )}
    </div>
  )
}
