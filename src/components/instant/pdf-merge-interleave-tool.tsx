'use client'

// PDF Interleave — merge two PDFs by alternating pages for duplex scanning workflows.
// Runs entirely in the browser with pdf-lib; no file ever leaves this tab.

import { useCallback, useState } from 'react'
import { FileDown, RefreshCw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfMergeInterleaveTool() {
  const [fileA, setFileA] = useState<File | null>(null)
  const [fileB, setFileB] = useState<File | null>(null)
  const [pageCountA, setPageCountA] = useState(0)
  const [pageCountB, setPageCountB] = useState(0)
  const [merging, setMerging] = useState(false)
  const [orderPreview, setOrderPreview] = useState<string>('')
  const [settings, setSettings] = useToolSettings('pdf-merge-interleave', { reverseB: false })

  const pickA = useFilePick('application/pdf', (f) => {
    setFileA(f)
    setPageCountA(0)
    setOrderPreview('')
    PDFDocument.load(await f.arrayBuffer()).then((doc) => setPageCountA(doc.getPageCount())).catch(() => toast.error('First file is not a valid PDF.'))
  })
  const pickB = useFilePick('application/pdf', (f) => {
    setFileB(f)
    setPageCountB(0)
    setOrderPreview('')
    PDFDocument.load(await f.arrayBuffer()).then((doc) => setPageCountB(doc.getPageCount())).catch(() => toast.error('Second file is not a valid PDF.'))
  })

  const clearAll = useCallback(() => {
    setFileA(null); setFileB(null); setPageCountA(0); setPageCountB(0); setOrderPreview('')
  }, [])

  const computeOrder = useCallback(() => {
    const total = Math.max(pageCountA, pageCountB)
    if (!total) return ''
    const items: string[] = []
    for (let i = 0; i < total; i++) {
      if (i < pageCountA) items.push(`A${i + 1}`)
      if (i < pageCountB) items.push(settings.reverseB ? `B${pageCountB - i}` : `B${i + 1}`)
    }
    return items.join(' → ')
  }, [pageCountA, pageCountB, settings.reverseB])

  const merge = useCallback(async () => {
    if (!fileA || !fileB) {
      toast.error('Please select both PDF files.')
      return
    }
    setMerging(true)
    try {
      const [docA, docB] = await Promise.all([
        PDFDocument.load(await fileA.arrayBuffer()),
        PDFDocument.load(await fileB.arrayBuffer()),
      ])
      const out = await PDFDocument.create()
      const max = Math.max(docA.getPageCount(), docB.getPageCount())
      for (let i = 0; i < max; i++) {
        if (i < docA.getPageCount()) {
          const [p] = await out.copyPages(docA, [i])
          out.addPage(p)
        }
        if (i < docB.getPageCount()) {
          const srcIndex = settings.reverseB ? docB.getPageCount() - 1 - i : i
          const [p] = await out.copyPages(docB, [srcIndex])
          out.addPage(p)
        }
      }
      const bytes = await out.save()
      const blob = new Blob([bytes], { type: 'application/pdf' })
      downloadBlob(blob, safeFilename('interleaved.pdf'))
      toast.success('Interleaved PDF downloaded.')
    } catch {
      toast.error('Failed to merge PDFs. Check that both files are valid.')
    } finally {
      setMerging(false)
    }
  }, [fileA, fileB, settings.reverseB])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Files are never uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pdf-a">First PDF</Label>
          <Input id="pdf-a" type="file" accept="application/pdf" onChange={(e) => {
            const f = e.target.files?.[0]
            if (!f) return
            setFileA(f)
            setPageCountA(0)
            setOrderPreview('')
            PDFDocument.load(await f.arrayBuffer()).then((doc) => setPageCountA(doc.getPageCount())).catch(() => toast.error('First file is not a valid PDF.'))
          }} className="min-h-11 file:min-h-11 file:rounded-md file:border-0 file:bg-muted file:px-3 file:text-sm file:font-medium" />
          {fileA && <p className="text-xs text-muted-foreground">{fileA.name} · {pageCountA} pages</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="pdf-b">Second PDF</Label>
          <Input id="pdf-b" type="file" accept="application/pdf" onChange={(e) => {
            const f = e.target.files?.[0]
            if (!f) return
            setFileB(f)
            setPageCountB(0)
            setOrderPreview('')
            PDFDocument.load(await f.arrayBuffer()).then((doc) => setPageCountB(doc.getPageCount())).catch(() => toast.error('Second file is not a valid PDF.'))
          }} className="min-h-11 file:min-h-11 file:rounded-md file:border-0 file:bg-muted file:px-3 file:text-sm file:font-medium" />
          {fileB && <p className="text-xs text-muted-foreground">{fileB.name} · {pageCountB} pages</p>}
        </div>
      </div>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="reverse-b" className="text-sm font-normal">Reverse second PDF order</Label>
        <Switch
          id="reverse-b"
          checked={settings.reverseB}
          onCheckedChange={(v) => setSettings({ reverseB: v })}
        />
      </div>
      {orderPreview && (
        <div className="rounded-md border bg-muted/40 p-3">
          <p className="text-xs font-medium text-muted-foreground">Page order preview</p>
          <p className="mt-1 break-words text-xs text-foreground">{orderPreview}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={merge} disabled={merging || !fileA || !fileB} className="min-h-11">
          <RefreshCw className={merging ? 'animate-spin' : ''} />
          {merging ? 'Merging…' : 'Merge PDFs'}
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11">
          <Trash2 /> Clear
        </Button>
      </div>
    </div>
  )
}
