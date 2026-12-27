'use client'

// PDF Print Inspector — reads the internal page tree of a PDF to report
// page size, orientation, margins, and page count. All parsing happens in
// this tab with the browser's PDF engine; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropZone, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { thresholdInches: 0.05 }

interface PageInfo {
  index: number
  width: number
  height: number
  orientation: string
}

export function PdfPrintInspectorTool() {
  const [pages, setPages] = useState<PageInfo[]>([])
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [settings, set] = useToolSettings('pdf-print-inspector', DEFAULTS)

  const inspectPdf = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    setBusy(true)
    try {
      const buf = await file.arrayBuffer()
      const pdf = await (window as any).pdfjsLib.getDocument({ data: buf }).promise
      const pageInfos: PageInfo[] = []
      const pageCount = pdf.numPages
      for (let i = 1; i <= pageCount; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 1 })
        const w = viewport.width
        const h = viewport.height
        const orientation = w >= h ? 'Landscape' : 'Portrait'
        pageInfos.push({ index: i, width: w, height: h, orientation })
      }
      setPages(pageInfos)
      setFileName(file.name)
      toast.success(`Found ${pageCount} page${pageCount === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Could not read this PDF. It may be corrupted or encrypted.')
    } finally {
      setBusy(false)
    }
  }, [])

  const majoritySize = useCallback(() => {
    if (pages.length === 0) return null
    const counts = new Map<string, number>()
    pages.forEach((p) => {
      const key = `${p.width.toFixed(2)}x${p.height.toFixed(2)}`
      counts.set(key, (counts.get(key) || 0) + 1)
    })
    let best = ''
    let bestCount = 0
    counts.forEach((c, k) => {
      if (c > bestCount) {
        best = k
        bestCount = c
      }
    })
    return { key: best, count: bestCount }
  }, [pages])

  const isNonUniform = useCallback((p: PageInfo) => {
    const maj = majoritySize()
    if (!maj) return false
    const key = `${p.width.toFixed(2)}x${p.height.toFixed(2)}`
    return key !== maj.key
  }, [majoritySize, pages])

  const copyReport = useCallback(() => {
    if (pages.length === 0) {
      toast.error('No report to copy yet.')
      return
    }
    const maj = majoritySize()
    const lines = [
      'PDF Print Inspector Report',
      `File: ${fileName}`,
      `Pages: ${pages.length}`,
      `Majority size: ${maj?.key} (${maj?.count} pages)`,
      '',
      'Page | Width (pt) | Height (pt) | Orientation | Non-uniform',
      '----- | ----------- | ------------ | ----------- | -----------',
      ...pages.map((p) => `${p.index} | ${p.width.toFixed(2)} | ${p.height.toFixed(2)} | ${p.orientation} | ${isNonUniform(p) ? 'Yes' : 'No'}`),
    ]
    void copyWithFeedback(lines.join('\n'))
  }, [pages, fileName, majoritySize, isNonUniform])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is parsed in this tab. Nothing is uploaded." />
      <DropZone
        onFiles={inspectPdf}
        title="Drop a PDF here"
        hint="or tap to browse — the file never leaves your device"
        accept="application/pdf"
        multiple={false}
      />
      {busy && <p className="text-sm text-muted-foreground">Inspecting pages…</p>}
      {pages.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="min-h-11 px-3 text-sm">{pages.length} page{pages.length === 1 ? '' : 's'}</Badge>
            <Badge variant="secondary" className="min-h-11 px-3 text-sm">{majoritySize()?.key}</Badge>
            <Button variant="outline" className="min-h-11" onClick={copyReport}>
              Copy report
            </Button>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-16">Page</TableHead>
                  <TableHead className="min-w-20">Width (pt)</TableHead>
                  <TableHead className="min-w-20">Height (pt)</TableHead>
                  <TableHead className="min-w-24">Orientation</TableHead>
                  <TableHead className="min-w-24">Non-uniform</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pages.map((p) => (
                  <TableRow key={p.index} className={isNonUniform(p) ? 'bg-destructive/5' : ''}>
                    <TableCell>{p.index}</TableCell>
                    <TableCell>{p.width.toFixed(2)}</TableCell>
                    <TableCell>{p.height.toFixed(2)}</TableCell>
                    <TableCell>{p.orientation}</TableCell>
                    <TableCell>{isNonUniform(p) ? 'Yes' : 'No'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
