'use client'

// PDF Page Sizes — read the dimensions and orientation of every page in a PDF
// and show them in a table. Uses the browser's built-in PDF parser, so the
// file never leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, DownloadAllButton, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

interface PageInfo {
  number: number
  width: number
  height: number
  orientation: string
}

const DEFAULTS = {
  includeOrientation: true,
}

export function PdfPageSizeInfoTool() {
  const [pages, setPages] = useState<PageInfo[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('pdf-page-size-info', DEFAULTS)

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('Choose a PDF file first.')
      return
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('That file is not a PDF.')
      return
    }
    try {
      const buf = await file.arrayBuffer()
      const pdf = await (window as any).pdfjsLib?.getDocument({ data: buf }).promise
      if (!pdf) {
        toast.error('Could not read this PDF.')
        return
      }
      const results: PageInfo[] = []
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 1 })
        const width = viewport.width
        const height = viewport.height
        const orientation = height >= width ? 'Portrait' : 'Landscape'
        results.push({ number: i, width, height, orientation })
      }
      setPages(results)
      setFileName(file.name)
      toast.success(`Read ${results.length} page${results.length === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Could not parse that PDF.')
    }
  }, [])

  const reportText = useCallback(() => {
    if (!pages.length) return ''
    const lines = [
      `PDF Page Sizes Report`,
      `File: ${fileName}`,
      `Generated: ${new Date().toLocaleString()}`,
      '',
      `Page | Width (pt) | Height (pt) | Orientation`,
      '-----|-------------|--------------|------------',
      ...pages.map(p => `${p.number} | ${p.width} | ${p.height} | ${p.orientation}`),
    ]
    return lines.join('\n')
  }, [pages, fileName])

  const handleDownload = useCallback(() => {
    const text = reportText()
    if (!text) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'pdf-page-sizes.txt')
  }, [reportText])

  const handleCopy = useCallback(() => {
    const text = reportText()
    if (!text) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(text)
  }, [reportText])

  const clearAll = useCallback(() => {
    setPages([])
    setFileName('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read in this tab and never leaves your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop a PDF here"
        hint="or click to browse — no upload, all local"
        accept=".pdf"
        multiple={false}
      />
      {pages.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{fileName}</h2>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                Copy report
              </Button>
              <DownloadAllButton
                files={[{ name: 'pdf-page-sizes.txt', blob: new Blob([reportText()], { type: 'text/plain' }) }]}
                archiveName="pdf-page-sizes.txt"
              />
              <TwoStepClear
                question="Clear the page size report?"
                onErase={clearAll}
              />
            </div>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Page</TableHead>
                      <TableHead>Width (pt)</TableHead>
                      <TableHead>Height (pt)</TableHead>
                      {settings.includeOrientation && <TableHead>Orientation</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pages.map(p => (
                      <TableRow key={p.number}>
                        <TableCell>{p.number}</TableCell>
                        <TableCell>{p.width}</TableCell>
                        <TableCell>{p.height}</TableCell>
                        {settings.includeOrientation && <TableCell>{p.orientation}</TableCell>}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
