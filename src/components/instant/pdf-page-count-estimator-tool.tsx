'use client'

// PDF Page Estimator — reads a PDF's page count and estimates total file size
// from a per-page size. All processing happens on-device in the browser.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, safeFilename } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { perPageKb: 50, preset: 'text' }

const PRESETS: Record<string, number> = { text: 10, scan: 500, mixed: 100 }

export function PdfPageCountEstimatorTool() {
  const [settings, set] = useToolSettings('pdf-page-count-estimator', DEFAULTS)
  const [pageCount, setPageCount] = useState<number | null>(null)
  const [fileName, setFileName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const pickFile = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please pick a PDF file.')
      return
    }
    const buf = await file.arrayBuffer()
    const bytes = new Uint8Array(buf)
    const text = new TextDecoder().decode(bytes.subarray(0, Math.min(bytes.length, 1024 * 1024)))
    const countMatch = text.match(/\/Type\s*\/Page[^s]/g)
    if (!countMatch) {
      toast.error('Could not read page count from this PDF.')
      return
    }
    setPageCount(countMatch.length)
    setFileName(file.name)
    toast.success(`Found ${countMatch.length} pages.`)
  }, [])

  const perPageKb = settings.preset === 'custom' ? settings.perPageKb : PRESETS[settings.preset] ?? 10
  const totalKb = pageCount ? pageCount * perPageKb : 0

  const downloadCsv = useCallback(() => {
    if (!pageCount) {
      toast.error('Pick a PDF first.')
      return
    }
    const rows = [
      ['Page', 'Est. Size (KB)'],
      ...Array.from({ length: pageCount }, (_, i) => [String(i + 1), perPageKb.toFixed(1)]),
      ['Total', totalKb.toFixed(1)],
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename(fileName.replace(/\.pdf$/i, '') + '-page-estimate.csv', 'pdf-page-estimate.csv'))
  }, [pageCount, perPageKb, totalKb, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="pdf-file">PDF file</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="pdf-file"
            type="file"
            accept="application/pdf,.pdf"
            ref={fileInputRef}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
            }}
            className="min-h-11 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-foreground"
          />
          <Button onClick={pickFile} className="min-h-11 sm:w-auto">Browse</Button>
        </div>
      </div>

      {pageCount !== null && (
        <div className="rounded-md border bg-background p-4">
          <p className="text-sm text-muted-foreground">Pages detected</p>
          <p className="text-2xl font-bold">{pageCount}</p>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="preset">Document type</Label>
        <Select
          value={settings.preset}
          onValueChange={(v) => set({ preset: v })}
        >
          <SelectTrigger id="preset" className="min-h-11 w-full">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="text">Text (≈10 KB/page)</SelectItem>
            <SelectItem value="scan">Scan (≈500 KB/page)</SelectItem>
            <SelectItem value="mixed">Mixed (≈100 KB/page)</SelectItem>
            <SelectItem value="custom">Custom</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.preset === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="per-page">Per-page size (KB)</Label>
          <Input
            id="per-page"
            type="number"
            min="1"
            value={settings.perPageKb}
            onChange={(e) => set({ perPageKb: Math.max(1, Number(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
      )}

      {pageCount !== null && (
        <div className="rounded-md border bg-background p-4 space-y-2">
          <p className="text-sm text-muted-foreground">Estimated total size</p>
          <p className="text-2xl font-bold">{totalKb.toFixed(0)} KB</p>
          <p className="text-xs text-muted-foreground">≈ {(totalKb / 1024).toFixed(2)} MB</p>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={downloadCsv}>
            Download CSV breakdown
          </Button>
        </div>
      )}
    </div>
  )
}
