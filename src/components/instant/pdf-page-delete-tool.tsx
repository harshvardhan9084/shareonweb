'use client'

// Delete PDF Pages — a visual page picker that removes selected pages
// from a PDF using pdf-lib, entirely in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = {}

export function PdfPageDeleteTool() {
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [deleted, setDeleted] = useState<Set<number>>(new Set())
  const [thumbnails, setThumbnails] = useState<string[]>([])
  const [output, setOutput] = useState<Blob | null>(null)
  const [originalName, setOriginalName] = useState('')
  const [, set] = useState(DEFAULTS)

  const loadPdf = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const count = doc.getPageCount()
      if (count === 0) {
        toast.error('This PDF has no pages.')
        return
      }
      setPdfBytes(bytes)
      setPageCount(count)
      setDeleted(new Set())
      setOutput(null)
      setOriginalName(file.name.replace(/\.pdf$/i, '') || 'document')

      // Generate thumbnails by rendering each page to a canvas.
      const thumbs: string[] = []
      for (let i = 0; i < count; i++) {
        const page = doc.getPage(i)
        const { width, height } = page.getSize()
        const scale = Math.min(1, 160 / width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(width * scale)
        canvas.height = Math.floor(height * scale)
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          try {
            const pdfjsLib = await import('pdfjs-dist')
            const pdfDoc = await pdfjsLib.getDocument({ data: bytes }).promise
            const pdfPage = await pdfDoc.getPage(i + 1)
            const viewport = pdfPage.getViewport({ scale: 1 })
            const scaledViewport = pdfPage.getViewport({ scale: scale })
            canvas.width = Math.floor(scaledViewport.width)
            canvas.height = Math.floor(scaledViewport.height)
            await pdfPage.render({ canvasContext: ctx, viewport: scaledViewport }).promise
          } catch {
            thumbs.push('')
            continue
          }
        }
        thumbs.push(canvas.toDataURL('image/jpeg', 0.5))
      }
      setThumbnails(thumbs)
      toast.success(`Loaded ${count} pages`)
    } catch {
      toast.error('Could not read that PDF file.')
    }
  }, [])

  const togglePage = useCallback((index: number) => {
    setDeleted((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
    setOutput(null)
  }, [])

  const runDelete = useCallback(async () => {
    if (!pdfBytes) {
      toast.error('Drop a PDF first.')
      return
    }
    if (deleted.size === 0) {
      toast.error('Select at least one page to delete.')
      return
    }
    if (deleted.size >= pageCount) {
      toast.error('You can\'t delete every page.')
      return
    }
    try {
      const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true })
      const indices = Array.from(deleted).sort((a, b) => b - a)
      for (const i of indices) doc.removePage(i)
      const outBytes = await doc.save()
      setOutput(new Blob([outBytes as BlobPart], { type: 'application/pdf' }))
      toast.success(`Removed ${deleted.size} page${deleted.size > 1 ? 's' : ''}`)
    } catch {
      toast.error('Something went wrong while saving.')
    }
  }, [pdfBytes, deleted, pageCount])

  const resetAll = useCallback(() => {
    setPdfBytes(null)
    setPageCount(0)
    setDeleted(new Set())
    setThumbnails([])
    setOutput(null)
    setOriginalName('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab and never leaves your device." />
      {!pdfBytes ? (
        <DropZone
          onFiles={loadPdf}
          title="Drop your PDF here"
          hint="Click to browse — pages will appear below"
          accept="application/pdf"
          multiple={false}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <Label className="text-base font-medium">{originalName}.pdf</Label>
              <p className="text-sm text-muted-foreground">
                {pageCount} pages · {deleted.size} marked for deletion
              </p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={resetAll}>
              New file
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: pageCount }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => togglePage(i)}
                aria-pressed={deleted.has(i)}
                aria-label={`Page ${i + 1}${deleted.has(i) ? ', marked for deletion' : ''}`}
                className={`group relative flex min-h-11 flex-col items-center gap-1 rounded-lg border p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${deleted.has(i) ? 'border-destructive bg-destructive/10' : 'border-border bg-background hover:bg-accent'}`}
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm bg-muted">
                  {thumbnails[i] && (
                    <img src={thumbnails[i]} alt={`Page ${i + 1} preview`} className="h-full w-full object-cover" />
                  )}
                  {deleted.has(i) && (
                    <div className="absolute inset-0 flex items-center justify-center bg-destructive/40">
                      <span className="text-2xl font-bold text-white">✕</span>
                    </div>
                  )}
                </div>
                <span className={`text-xs font-medium ${deleted.has(i) ? 'text-destructive' : 'text-muted-foreground'}`}>
                  Page {i + 1}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              onClick={runDelete}
              disabled={deleted.size === 0 || deleted.size >= pageCount}
              className="min-h-11 w-full sm:w-auto"
            >
              Delete selected pages
            </Button>
            {output && (
              <DownloadAllButton
                files={[{ name: `${originalName}-deleted.pdf`, blob: output }]}
                archiveName={`${originalName}-deleted.zip`}
              />
            )}
          </div>
        </>
      )}
    </div>
  )
}