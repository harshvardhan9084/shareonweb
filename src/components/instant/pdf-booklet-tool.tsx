'use client'

// Booklet PDF — reorder PDF pages into a fold-and-staple booklet imposition.
// All processing happens on-device with the browser's PDF APIs.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { pagesPerSheet: '4' }

export function PdfBookletTool() {
  const [settings, set] = useToolSettings('pdf-booklet', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [resultName, setResultName] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<File | null>(null)

  const onFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    if (!f.type.includes('pdf')) {
      toast.error('Please pick a PDF file.')
      return
    }
    fileRef.current = f
    setFile(f)
    setResultBlob(null)
    // Read page count
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const { PDFDocument } = await import('pdf-lib')
        const doc = await PDFDocument.load(reader.result as ArrayBuffer)
        setPageCount(doc.getPageCount())
      } catch {
        toast.error('Could not read that PDF.')
        setPageCount(0)
      }
    }
    reader.readAsArrayBuffer(f)
  }, [])

  const { pick, input } = useFilePick('application/pdf', false, false, onFiles)

  const runImposition = useCallback(async () => {
    if (!fileRef.current || !pageCount) {
      toast.error('Pick a PDF first.')
      return
    }
    setBusy(true)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(await fileRef.current.arrayBuffer())
      const dest = await PDFDocument.create()
      const perSheet = settings.pagesPerSheet === '2' ? 2 : 4
      const totalPages = src.getPageCount()
      const sheetCount = Math.ceil(totalPages / perSheet)
      const totalSlots = sheetCount * perSheet

      // Build imposition order
      const order: number[] = []
      for (let sheet = 0; sheet < sheetCount; sheet++) {
        if (perSheet === 2) {
          // 2-up: [front-left, front-right] on one side; back is reversed
          const frontLeft = sheet * 2
          const frontRight = sheet * 2 + 1
          order.push(frontLeft, frontRight)
        } else {
          // 4-up booklet: standard folio ordering
          const first = sheet * 2
          const second = sheet * 2 + 1
          const third = totalSlots - 1 - sheet * 2
          const fourth = totalSlots - 2 - sheet * 2
          order.push(first, third, second, fourth)
        }
      }

      // Copy pages in new order, pad with blank pages if needed
      for (const idx of order) {
        if (idx < totalPages) {
          const [copied] = await dest.copyPages(src, [idx])
          dest.addPage(copied)
        } else {
          dest.addPage([500, 700])
        }
      }

      const bytes = await dest.save()
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })
      const base = safeFilename(fileRef.current.name.replace(/\.pdf$/i, ''), 'booklet')
      setResultBlob(blob)
      setResultName(`${base}-booklet.pdf`)
      toast.success('Booklet PDF ready.')
    } catch {
      toast.error('Could not process the PDF.')
    } finally {
      setBusy(false)
    }
  }, [settings.pagesPerSheet, pageCount])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab. Nothing is uploaded." />
      {input}
      <div className="space-y-2">
        <Label>PDF file</Label>
        <Button variant="outline" onClick={pick} className="min-h-11 w-full">
          {file ? file.name : 'Choose a PDF'}
        </Button>
        {pageCount > 0 && (
          <p className="text-sm text-muted-foreground">{pageCount} pages detected</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="pps">Pages per sheet</Label>
        <Select
          value={settings.pagesPerSheet}
          onValueChange={(v) => set({ pagesPerSheet: v })}
        >
          <SelectTrigger id="pps" className="min-h-11 w-full">
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="4">4 (staple booklet)</SelectItem>
            <SelectItem value="2">2 (simple fold)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={runImposition} disabled={busy || !pageCount} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Working…' : 'Make booklet'}
      </Button>
      {resultBlob && (
        <div className="space-y-2">
          <DownloadAllButton
            files={[{ name: resultName, blob: resultBlob }]}
            archiveName="booklet.zip"
          />
        </div>
      )}
    </div>
  )
}