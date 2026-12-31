'use client'

// PDF Interleave — merge two PDFs by alternating their pages, useful for
// combining front and back scans of double-sided documents. All processing
// happens in this tab with pdf-lib; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { firstFile: 'A' }

export function PdfMergeInterleaveTool() {
  const [fileA, setFileA] = useState<File | null>(null)
  const [fileB, setFileB] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [settings, set] = useToolSettings('pdf-merge-interleave', DEFAULTS)

  const run = useCallback(async () => {
    if (!fileA || !fileB) {
      toast.error('Please select both PDF files first.')
      return
    }
    setBusy(true)
    try {
      const bufA = await fileA.arrayBuffer()
      const bufB = await fileB.arrayBuffer()
      const pdfA = await PDFDocument.load(bufA)
      const pdfB = await PDFDocument.load(bufB)
      const out = await PDFDocument.create()
      const aCount = pdfA.getPageCount()
      const bCount = pdfB.getPageCount()
      const max = Math.max(aCount, bCount)
      const firstIsA = settings.firstFile === 'A'
      for (let i = 0; i < max; i++) {
        if (firstIsA) {
          if (i < aCount) out.copyPages(pdfA, [i])
          if (i < bCount) out.copyPages(pdfB, [i])
        } else {
          if (i < bCount) out.copyPages(pdfB, [i])
          if (i < aCount) out.copyPages(pdfA, [i])
        }
      }
      const bytes = await out.save()
      downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }), 'interleaved.pdf')
      toast.success('Merged PDF downloaded.')
    } catch {
      toast.error('Could not read the PDF files.')
    } finally {
      setBusy(false)
    }
  }, [fileA, fileB, settings.firstFile])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Both PDFs are processed in this tab with pdf-lib. Nothing leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pdf-a">First PDF</Label>
          <DropZone
            onFiles={(files) => setFileA(files[0] ?? null)}
            title="Drop PDF A here"
            hint={fileA ? `${fileA.name} · ${formatBytes(fileA.size)}` : 'First file in the alternating sequence'}
            accept="application/pdf"
            multiple={false}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pdf-b">Second PDF</Label>
          <DropZone
            onFiles={(files) => setFileB(files[0] ?? null)}
            title="Drop PDF B here"
            hint={fileB ? `${fileB.name} · ${formatBytes(fileB.size)}` : 'Second file in the alternating sequence'}
            accept="application/pdf"
            multiple={false}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="first-select">Which file goes first?</Label>
        <Select value={settings.firstFile} onValueChange={(v) => set({ firstFile: v })}>
          <SelectTrigger id="first-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose first file" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="A">PDF A first</SelectItem>
            <SelectItem value="B">PDF B first</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
        <span>Page order: {settings.firstFile === 'A' ? 'A1, B1, A2, B2…' : 'B1, A1, B2, A2…'}</span>
        <span>· A: {fileA ? `${fileA.name} (${formatBytes(fileA.size)})` : 'not selected'}</span>
        <span>· B: {fileB ? `${fileB.name} (${formatBytes(fileB.size)})` : 'not selected'}</span>
      </div>
      <Button onClick={run} disabled={!fileA || !fileB || busy} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Merging…' : 'Merge and Download'}
      </Button>
    </div>
  )
}
