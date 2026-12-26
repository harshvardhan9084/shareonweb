'use client'

// PDF Page Sizes — reads a PDF's page dimensions and orientation entirely in
// the browser using pdf-lib. No file ever leaves this device.

import { useCallback, useState } from 'react'
import { Copy, Download, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfPageSizeInfoTool() {
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<Array<{ page: number; widthPt: number; heightPt: number; orientation: string }>>([])
  const [settings, setSettings] = useToolSettings('pdf-page-size-info', { unit: 'inches' as 'inches' | 'points' })

  const handleFile = useCallback(async (file: File) => {
    if (!file) return
    const name = file.name.toLowerCase()
    if (!name.endsWith('.pdf')) {
      toast.error('That file is not a PDF.')
      return
    }
    try {
      const bytes = await file.arrayBuffer()
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const pages = doc.getPages()
      if (!pages.length) {
        toast.error('This PDF has no pages.')
        return
      }
      const parsed = pages.map((p, i) => {
        const { width, height } = p.getSize()
        return {
          page: i + 1,
          widthPt: Number(width.toFixed(2)),
          heightPt: Number(height.toFixed(2)),
          orientation: width > height ? 'Landscape' : width < height ? 'Portrait' : 'Square',
        }
      })
      setRows(parsed)
      setFileName(file.name)
      toast.success(`Read ${parsed.length} page${parsed.length === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Could not read that PDF. It may be corrupted or password-protected.')
    }
  }, [])

  const formatPt = (pt: number) => `${pt} pt`
  const formatIn = (pt: number) => `${(pt / 72).toFixed(2)} in`

  const formatValue = (pt: number) =>
    settings.unit === 'points' ? formatPt(pt) : formatIn(pt)

  const resultText = useCallback(() => {
    if (!rows.length) return ''
    const header = `PDF Page Sizes — ${fileName}\n`
    const body = rows
      .map(
        (r) =>
          `Page ${r.page}: ${formatValue(r.widthPt)} × ${formatValue(r.heightPt)} (${r.orientation})`,
      )
      .join('\n')
    return header + body
  }, [rows, fileName, settings.unit])

  const handleCopy = useCallback(() => {
    const text = resultText()
    if (!text) {
      toast.error('Load a PDF first.')
      return
    }
    copyWithFeedback(text)
  }, [resultText])

  const handleDownload = useCallback(() => {
    const text = resultText()
    if (!text) {
      toast.error('Load a PDF first.')
      return
    }
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(fileName.replace(/\.pdf$/i, '') + '-page-sizes.txt'))
  }, [resultText, fileName])

  const clearAll = useCallback(() => {
    setRows([])
    setFileName('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The PDF is parsed in this tab. Nothing is uploaded." />

      <DropZone
        accept=".pdf"
        onFile={handleFile}
        label="Drop a PDF here or click to browse"
      />

      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {rows.length} page{rows.length === 1 ? '' : 's'} in {fileName}
            </span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={clearAll}>
              <FileText className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>

          <div className="overflow-hidden rounded-md border">
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="p-3 font-medium">Page</th>
                    <th className="p-3 font-medium">Width</th>
                    <th className="p-3 font-medium">Height</th>
                    <th className="p-3 font-medium">Orientation</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.page} className="border-t">
                      <td className="p-3">{r.page}</td>
                      <td className="p-3">{formatValue(r.widthPt)}</td>
                      <td className="p-3">{formatValue(r.heightPt)}</td>
                      <td className="p-3">{r.orientation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11">
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
