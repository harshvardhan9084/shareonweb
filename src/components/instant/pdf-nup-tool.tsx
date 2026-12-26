'use client'

// N-up PDF — arranges PDF pages onto 2-up or 4-up sheets for printing
// handouts. It uses pdf-lib to rebuild the document entirely on-device.

import { useCallback, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfNupTool() {
  const [settings, setSettings] = useToolSettings('pdf-nup', { layout: '2' })
  const [file, setFile] = useState<File | null>(null)
  const [sourcePages, setSourcePages] = useState(0)
  const [outputPages, setOutputPages] = useState(0)
  const [busy, setBusy] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const layoutNum = Number(settings.layout)

  const handleFile = useCallback(async (f: File) => {
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    if (f.size === 0) {
      toast.error('That PDF is empty.')
      return
    }
    try {
      const bytes = await f.arrayBuffer()
      const doc = await PDFDocument.load(bytes)
      const count = doc.getPageCount()
      if (count === 0) {
        toast.error('That PDF has no pages.')
        return
      }
      setFile(f)
      setSourcePages(count)
      setOutputPages(Math.ceil(count / layoutNum))
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(URL.createObjectURL(f))
    } catch {
      toast.error('Could not read that PDF file.')
    }
  }, [layoutNum, previewUrl])

  const run = useCallback(async () => {
    if (!file) {
      toast.error('Drop a PDF first.')
      return
    }
    setBusy(true)
    try {
      const bytes = await file.arrayBuffer()
      const src = await PDFDocument.load(bytes)
      const out = await PDFDocument.create()
      const srcPagesArr = src.getPages()
      const perSheet = layoutNum
      const cols = perSheet === 2 ? 2 : 2
      const rows = perSheet === 2 ? 1 : 2
      const margin = 12
      const gutter = 8
      const sheetW = 595
      const sheetH = 842
      const usableW = sheetW - margin * 2 - gutter * (cols - 1)
      const usableH = sheetH - margin * 2 - gutter * (rows - 1)
      const cellW = usableW / cols
      const cellH = usableH / rows

      for (let i = 0; i < srcPagesArr.length; i += perSheet) {
        const sheet = out.addPage([sheetW, sheetH])
        for (let j = 0; j < perSheet; j++) {
          const idx = i + j
          if (idx >= srcPagesArr.length) break
          const page = srcPagesArr[idx]
          const { width, height } = page.getSize()
          const scale = Math.min(cellW / width, cellH / height)
          const drawW = width * scale
          const drawH = height * scale
          const col = j % cols
          const row = Math.floor(j / cols)
          const x = margin + col * (cellW + gutter) + (cellW - drawW) / 2
          const y = sheetH - margin - (row + 1) * (cellH + gutter) + (cellH - drawH) / 2
          const embedded = await out.embedPage(page)
          sheet.drawPage(embedded, { x, y, width: drawW, height: drawH })
        }
      }

      const outBytes = await out.save()
      const outBlob = new Blob([outBytes], { type: 'application/pdf' })
      const baseName = file.name.replace(/\.pdf$/i, '')
      const outName = safeFilename(`${baseName}-${perSheet}up.pdf`)
      setOutputPages(await out.getPageCount())
      downloadBlob(outBlob, outName)
      toast.success(`Created ${outName}`)
    } catch {
      toast.error('Something went wrong while imposing the PDF.')
    } finally {
      setBusy(false)
    }
  }, [file, layoutNum])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      <div className="space-y-2">
        <Label>Pages per sheet</Label>
        <RadioGroup
          value={settings.layout}
          onValueChange={(v) => setSettings(v)}
          className="flex gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="2" id="nup-2" className="h-5 w-5" />
            <Label htmlFor="nup-2">2-up</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="4" id="nup-4" className="h-5 w-5" />
            <Label htmlFor="nup-4">4-up</Label>
          </div>
        </RadioGroup>
      </div>

      <DropZone onFile={handleFile} accept="application/pdf" />

      {file && (
        <div className="rounded-lg border border-border bg-background p-4">
          <p className="text-sm">
            <span className="font-medium">{file.name}</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {sourcePages} pages → {outputPages} sheets
          </p>
        </div>
      )}

      {previewUrl && (
        <div className="space-y-2">
          <Label htmlFor="pdf-preview">Preview</Label>
          <iframe id="pdf-preview" src={previewUrl} className="h-64 w-full rounded-md border border-border" title="PDF preview" />
        </div>
      )}

      <Button onClick={run} disabled={busy || !file} className="min-h-11 w-full sm:w-auto">
        <Download className="mr-2 h-4 w-4" />
        {busy ? 'Working…' : 'Download N-up PDF'}
      </Button>
    </div>
  )
}
