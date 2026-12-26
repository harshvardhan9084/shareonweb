'use client'

// Extract PDF Pages — pulls a range of pages out of a PDF into a new file.
// Everything runs in the browser: the source PDF is parsed and the selected
// pages are copied into a fresh PDF, all locally in this tab.

import { useCallback, useRef, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface PdfPageExtractSettings {
  startPage: string
  endPage: string
}

export function PdfPageExtractTool() {
  const settings = useToolSettings<PdfPageExtractSettings>('pdf-page-extract-settings-v1', {
    startPage: '1',
    endPage: '1',
  })
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (f: File) => {
    if (!f || !f.type.includes('pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    setFile(f)
    // Use PDF.js from the global scope (loaded via CDN in the layout).
    const pdfjsLib = (window as unknown as { pdfjsLib?: any }).pdfjsLib
    if (!pdfjsLib) {
      toast.error('PDF engine not loaded — try again in a moment.')
      return
    }
    try {
      const buf = await f.arrayBuffer()
      const doc = await pdfjsLib.getDocument({ data: buf }).promise
      setPageCount(doc.numPages)
      doc.destroy()
      document.dispatchEvent(new CustomEvent('pdf-pages', { detail: doc.numPages }))
    } catch {
      setPageCount(0)
      toast.error('Could not read that PDF.')
    }
  }, [])

  const extract = useCallback(async () => {
    if (!file) {
      toast.error('Drop a PDF first.')
      return
    }
    const start = parseInt(settings.startPage, 10)
    const end = parseInt(settings.endPage, 10)
    if (isNaN(start) || isNaN(end) || start < 1 || end < start || end > pageCount) {
      toast.error('Enter a valid page range.')
      return
    }
    setBusy(true)
    try {
      const pdfjsLib = (window as unknown as { pdfjsLib?: any }).pdfjsLib
      const buf = await file.arrayBuffer()
      const doc = await pdfjsLib.getDocument({ data: buf }).promise
      const out = await pdfjsLib.PDFDocument.create()
      for (let i = start - 1; i < end; i++) {
        const page = await doc.getPage(i + 1)
        const viewport = page.getViewport({ scale: 1 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport }).promise
        const png = canvas.toDataURL('image/png')
        const img = await out.embedPng(png)
        const newPage = out.addPage([viewport.width, viewport.height])
        newPage.drawImage(img, { x: 0, y: 0, width: viewport.width, height: viewport.height })
      }
      const outBytes = await out.save()
      const outBlob = new Blob([outBytes], { type: 'application/pdf' })
      downloadBlob(outBlob, safeFilename(file.name.replace(/\.pdf$/i, '') + '-pages-' + start + '-' + end + '.pdf'))
      toast.success('Extracted pages ' + start + '–' + end + '.')
      doc.destroy()
    } catch {
      toast.error('Failed to extract pages.')
    } finally {
      setBusy(false)
    }
  }, [file, settings.startPage, settings.endPage, pageCount])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves this device." />
      <DropZone
        onFile={handleFile}
        accept="application/pdf"
        label="Drop your PDF here"
        hint={file ? (file.name + ' · ' + pageCount + ' pages') : 'or click to browse'}
      />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="start-page">First page</Label>
          <Input
            id="start-page"
            type="number"
            min={1}
            max={pageCount || 1}
            value={settings.startPage}
            onChange={(e) => settings.set({ startPage: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-page">Last page</Label>
          <Input
            id="end-page"
            type="number"
            min={1}
            max={pageCount || 1}
            value={settings.endPage}
            onChange={(e) => settings.set({ endPage: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <FileText className="h-4 w-4" />
        <span>{pageCount ? (pageCount + ' pages in source') : 'Load a PDF to see its page count'}</span>
      </div>
      <Button onClick={extract} disabled={busy || !pageCount} className="min-h-11 w-full sm:w-auto">
        <Download className="mr-2 h-4 w-4" />
        {busy ? 'Extracting…' : 'Extract pages'}
      </Button>
    </div>
  )
}
