'use client'

// Extract PDF Pages — pulls a range of pages out of a PDF and saves them as a new file.
// Uses pdf-lib in the browser, so the file never leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { start: 1, end: 1 }

export function PdfPageExtractTool() {
  const [settings, set] = useToolSettings('pdf-page-extract', DEFAULTS)
  const [fileName, setFileName] = useState('')
  const [totalPages, setTotalPages] = useState(0)
  const [fileBytes, setFileBytes] = useState<ArrayBuffer | null>(null)

  const pickFile = useCallback(async (file: File) => {
    setFileName(file.name)
    try {
      const bytes = await file.arrayBuffer()
      const doc = await PDFDocument.load(bytes)
      setTotalPages(doc.getPageCount())
      setFileBytes(bytes)
      set({ end: Math.min(1, doc.getPageCount()) })
    } catch {
      toast.error('That file is not a valid PDF.')
      setTotalPages(0)
      setFileName('')
      setFileBytes(null)
    }
  }, [set])

  const extract = useCallback(async () => {
    if (!fileBytes) {
      toast.error('Pick a PDF file first.')
      return
    }
    const start = Math.max(1, Math.floor(settings.start))
    const end = Math.min(totalPages, Math.floor(settings.end))
    if (start > end) {
      toast.error('Start page must be before end page.')
      return
    }
    try {
      const srcDoc = await PDFDocument.load(fileBytes)
      const outDoc = await PDFDocument.create()
      const pages = await outDoc.copyPages(srcDoc, Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i))
      pages.forEach((p) => outDoc.addPage(p))
      const outBytes = await outDoc.save()
      const blob = new Blob([outBytes as BlobPart], { type: 'application/pdf' })
      const base = fileName.replace(/\.pdf$/i, '')
      downloadBlob(blob, `${base}_pages_${start}-${end}.pdf`)
      toast.success('Extracted pages downloaded.')
    } catch {
      toast.error('Could not extract those pages.')
    }
  }, [fileBytes, fileName, settings.start, settings.end, totalPages])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab using pdf-lib. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="pdf-file">PDF file</Label>
        <Input
          id="pdf-file"
          type="file"
          accept="application/pdf"
          className="min-h-11 cursor-pointer"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) pickFile(f)
          }}
        />
        {fileName && <p className="text-sm text-muted-foreground">{fileName} · {totalPages} pages</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="start-page">Start page</Label>
          <Input
            id="start-page"
            type="number"
            min={1}
            max={totalPages || 1}
            value={settings.start}
            onChange={(e) => set({ start: Math.max(1, Number(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-page">End page</Label>
          <Input
            id="end-page"
            type="number"
            min={1}
            max={totalPages || 1}
            value={settings.end}
            onChange={(e) => set({ end: Math.min(totalPages || 1, Math.max(1, Number(e.target.value) || 1)) })}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={extract} disabled={!totalPages} className="min-h-11 w-full sm:w-auto">
        Extract pages
      </Button>
    </div>
  )
}