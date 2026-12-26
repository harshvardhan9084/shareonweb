'use client'

// PDF Normalize A4 — Scales odd-sized pages onto uniform A4 sheets.
// All processing is done locally with pdf-lib; no file ever leaves the device.

import { useCallback, useState } from 'react'
import { FileDown, FileScan, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfA4NormalizeTool() {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useToolSettings('pdf-a4-normalize', { forceAll: false })

  const A4 = { width: 595.28, height: 841.89 }

  const processFile = useCallback(
    async (selected: File) => {
      if (!selected.name.toLowerCase().endsWith('.pdf')) {
        toast.error('Please pick a PDF file.')
        return
      }
      if (selected.size === 0) {
        toast.error('That PDF is empty.')
        return
      }
      setBusy(true)
      try {
        const bytes = await selected.arrayBuffer()
        const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true })
        const outDoc = await PDFDocument.create()

        const pages = srcDoc.getPages()
        if (pages.length === 0) {
          toast.error('This PDF has no pages.')
          return
        }

        for (let i = 0; i < pages.length; i++) {
          const page = pages[i]
          const { width, height } = page.getSize()
          const isA4 = Math.abs(width - A4.width) < 2 && Math.abs(height - A4.height) < 2
          const needsScale = !isA4 || settings.forceAll

          if (!needsScale) {
            const embedded = await outDoc.copyPages(srcDoc, [i])
            outDoc.addPage(embedded[0])
            continue
          }

          const newPage = outDoc.addPage([A4.width, A4.height])
          const scale = Math.min(A4.width / width, A4.height / height) * 0.95
          const scaledW = width * scale
          const scaledH = height * scale
          const x = (A4.width - scaledW) / 2
          const y = (A4.height - scaledH) / 2
          const embedded = await outDoc.copyPages(srcDoc, [i])
          newPage.drawPage(embedded[0], { x, y, width: scaledW, height: scaledH })
        }

        const outBytes = await outDoc.save()
        const outBlob = new Blob([outBytes], { type: 'application/pdf' })
        const baseName = safeFilename(selected.name.replace(/\.pdf$/i, ''))
        downloadBlob(outBlob, `${baseName}-a4.pdf`)
        toast.success('Normalized PDF downloaded.')
      } catch {
        toast.error('Could not read that PDF.')
      } finally {
        setBusy(false)
      }
    },
    [settings.forceAll]
  )

  const handleFile = useCallback(
    (f: File) => {
      setFile(f)
      processFile(f)
    },
    [processFile]
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed locally in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="pdf-dropzone" className="text-sm font-medium">PDF file</Label>
        <DropZone onFile={handleFile} accept="application/pdf" />
      </div>
      {file && (
        <div className="flex items-center gap-2 rounded-md border p-3 text-sm">
          <FileScan className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{file.name}</span>
          <span className="ml-auto shrink-0 text-muted-foreground">{(file.size / 1024).toFixed(0)} KB</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-4 rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="force-all">Force all pages to A4</Label>
          <p className="text-xs text-muted-foreground">Also rescale pages that are already A4.</p>
        </div>
        <Switch
          id="force-all"
          checked={settings.forceAll}
          onCheckedChange={(v) => setSettings(v)}
          className="min-h-11 min-w-11"
        />
      </div>
      <Button
        onClick={() => file && processFile(file)}
        disabled={!file || busy}
        className="min-h-11 w-full sm:w-auto"
      >
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
        {busy ? 'Normalizing…' : 'Normalize & Download'}
      </Button>
    </div>
  )
}
