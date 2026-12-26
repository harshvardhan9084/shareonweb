'use client'

// Delete PDF Pages — visual page picker that removes selected pages from a PDF.
// Entirely on-device using pdf-lib; no uploads, no servers.

import { useCallback, useRef, useState } from 'react'
import { Download, Loader2, RotateCcw, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfPageDeleteTool() {
  const [pages, setPages] = useState<{ index: number; dataUrl: string }[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const [fileName, setFileName] = useState('')
  const fileRef = useRef<File | null>(null)
  const [settings, setSettings] = useToolSettings('pdf-page-delete', { autoPreview: true })

  const pickFile = useFilePick(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    fileRef.current = file
    setFileName(file.name)
    setSelected(new Set())
    setPages([])
    try {
      const buf = await file.arrayBuffer()
      const pdf = await PDFDocument.load(buf, { ignoreEncryption: true })
      const count = pdf.getPageCount()
      if (count === 0) {
        toast.error('That PDF has no pages.')
        return
      }
      const thumbnails: { index: number; dataUrl: string }[] = []
      for (let i = 0; i < count; i++) {
        const page = pdf.getPage(i)
        const { width, height } = page.getSize()
        const scale = Math.min(120 / width, 160 / height)
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(width * scale))
        canvas.height = Math.max(1, Math.round(height * scale))
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        try {
          await page.render({ canvasContext: ctx }).promise
        } catch {
          // fallback: blank page
        }
        thumbnails.push({ index: i, dataUrl: canvas.toDataURL('image/jpeg', 0.7) })
      }
      setPages(thumbnails)
      toast.success(`Loaded ${count} pages`)
    } catch {
      toast.error('Could not read that PDF file.')
      setPages([])
    }
  })

  const togglePage = useCallback((index: number) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }, [])

  const clearAll = useCallback(() => {
    setSelected(new Set())
    setPages([])
    setFileName('')
    fileRef.current = null
  }, [])

  const runDelete = useCallback(async () => {
    if (!fileRef.current) {
      toast.error('Please choose a PDF file first.')
      return
    }
    if (selected.size === 0) {
      toast.error('Select at least one page to remove.')
      return
    }
    if (selected.size >= pages.length) {
      toast.error('Cannot delete every page — keep at least one.')
      return
    }
    setBusy(true)
    try {
      const buf = await fileRef.current.arrayBuffer()
      const pdf = await PDFDocument.load(buf, { ignoreEncryption: true })
      const toRemove = new Set(selected)
      const keep = pdf.getPageIndices().filter(i => !toRemove.has(i))
      const out = await PDFDocument.create()
      const copied = await out.copyPages(pdf, keep)
      copied.forEach(p => out.addPage(p))
      const bytes = await out.save()
      const baseName = fileRef.current.name.replace(/\.pdf$/i, '') || 'document'
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), safeFilename(`${baseName}-cleaned.pdf`))
      toast.success(`Removed ${selected.size} page${selected.size > 1 ? 's' : ''}`)
      setSelected(new Set())
    } catch {
      toast.error('Something went wrong while processing the PDF.')
    } finally {
      setBusy(false)
    }
  }, [selected, pages.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves this device." />
      <DropZone onFile={pickFile} accept="application/pdf" label="Drop a PDF here or tap to browse" />
      {pages.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{pages.length} pages</Badge>
            <Badge variant={selected.size > 0 ? 'default' : 'outline'}>
              {selected.size} selected to remove
            </Badge>
            {fileName && (
              <span className="text-xs text-muted-foreground truncate max-w-[180px]">{fileName}</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pages.map((page) => (
              <button
                key={page.index}
                type="button"
                onClick={() => togglePage(page.index)}
                className={`group relative min-h-11 rounded-lg border p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  selected.has(page.index)
                    ? 'border-destructive bg-destructive/10'
                    : 'border-border hover:border-primary'
                }`}
                aria-pressed={selected.has(page.index)}
                aria-label={`Page ${page.index + 1}${selected.has(page.index) ? ', selected for removal' : ''}`}
              >
                <img
                  src={page.dataUrl}
                  alt={`Page ${page.index + 1} thumbnail`}
                  className="w-full rounded object-contain"
                />
                <span className="absolute left-1 top-1 rounded bg-background/90 px-1.5 py-0.5 text-xs font-medium">
                  {page.index + 1}
                </span>
                {selected.has(page.index) && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-destructive/20">
                    <X className="h-5 w-5 text-destructive" />
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={runDelete} disabled={busy || selected.size === 0} className="min-h-11 flex-1">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              {busy ? 'Processing…' : 'Download Cleaned PDF'}
            </Button>
            <Button
              variant="outline"
              onClick={clearAll}
              className="min-h-11"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
