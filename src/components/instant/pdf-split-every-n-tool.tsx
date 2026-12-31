'use client'

// PDF Split by Count — splits a PDF into chunks of N pages and packages them
// into a ZIP. Uses pdf-lib and jszip entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip, DropZone, DownloadAllButton, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'
import JSZip from 'jszip'

const DEFAULTS = { pagesPerChunk: '5' }

export function PdfSplitEveryNTool() {
  const [settings, set] = useToolSettings('pdf-split-every-n', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [chunks, setChunks] = useState<{ name: string; blob: Blob }[]>([])

  const pagesPerChunk = Math.max(1, parseInt(settings.pagesPerChunk, 10) || 1)

  const partCount = useMemo(() => {
    if (!pageCount) return 0
    return Math.ceil(pageCount / pagesPerChunk)
  }, [pageCount, pagesPerChunk])

  const handleFile = useCallback(async (files: File[]) => {
    const f = files[0]
    if (!f) return
    if (!f.type.includes('pdf') && !f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('That does not look like a PDF.')
      return
    }
    try {
      const buf = await f.arrayBuffer()
      const pdf = await PDFDocument.load(buf, { ignoreEncryption: true })
      setPageCount(pdf.getPageCount())
      setFile(f)
      setChunks([])
      toast.success(`Loaded PDF with ${pdf.getPageCount()} pages.`)
    } catch {
      toast.error('Could not read this PDF. It may be corrupted or protected.')
    }
  }, [])

  const runSplit = useCallback(async () => {
    if (!file || !pageCount) {
      toast.error('Pick a PDF file first.')
      return
    }
    try {
      const buf = await file.arrayBuffer()
      const src = await PDFDocument.load(buf, { ignoreEncryption: true })
      const zip = new JSZip()
      const base = file.name.replace(/\.pdf$/i, '') || 'document'

      for (let i = 0; i < partCount; i++) {
        const start = i * pagesPerChunk
        const end = Math.min(start + pagesPerChunk, pageCount)
        const doc = await PDFDocument.create()
        const pages = await doc.copyPages(src, Array.from({ length: end - start }, (_, j) => start + j))
        pages.forEach((p) => doc.addPage(p))
        const out = await doc.save()
        zip.file(`${base}-part-${i + 1}.pdf`, out)
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const entries = Array.from({ length: partCount }, (_, i) => ({
        name: `${base}-part-${i + 1}.pdf`,
        blob: new Blob([zipBlob]),
      }))
      setChunks(entries)
      toast.success(`Created ${partCount} part${partCount === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Something went wrong while splitting.')
    }
  }, [file, pageCount, pagesPerChunk, partCount])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <DropZone
        onFiles={handleFile}
        title="Drop your PDF here"
        hint="One PDF at a time"
        accept="application/pdf,.pdf"
        multiple={false}
      />

      {file && (
        <div className="rounded-md border bg-background p-3 text-sm">
          <span className="font-medium">{file.name}</span>
          <span className="text-muted-foreground"> — {formatBytes(file.size)}</span>
          <span className="ml-2 text-muted-foreground">· {pageCount} pages</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="pages-per-chunk">Pages per chunk</Label>
        <Select
          value={settings.pagesPerChunk}
          onValueChange={(v) => set({ pagesPerChunk: v })}
        >
          <SelectTrigger id="pages-per-chunk" className="min-h-11 w-full sm:w-40">
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            {['2', '3', '5', '10', '20', '50'].map((n) => (
              <SelectItem key={n} value={n}>{n} pages</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {pageCount > 0 && (
        <p className="text-sm text-muted-foreground">
          This will create <span className="font-medium text-foreground">{partCount}</span> file{partCount === 1 ? '' : 's'}.
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={runSplit} className="min-h-11 w-full sm:w-auto">
          Split PDF
        </Button>
        {chunks.length > 0 && (
          <DownloadAllButton files={chunks} archiveName={`${file?.name.replace(/\.pdf$/i, '') || 'document'}-split.zip`} />
        )}
      </div>
    </div>
  )
}
