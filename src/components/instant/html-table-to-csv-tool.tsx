'use client'

// HTML Table to CSV — parses pasted HTML table markup and converts it to
// clean CSV. Everything happens in this tab using the browser's DOMParser,
// so no data ever leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function escapeCsvCell(value: string): string {
  const trimmed = value.replace(/\s+/g, ' ').trim()
  if (trimmed.includes(',') || trimmed.includes('"') || trimmed.includes('\n') || trimmed.includes('\r')) {
    return '"' + trimmed.replace(/"/g, '""') + '"'
  }
  return trimmed
}

function htmlTableToCsv(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const table = doc.querySelector('table')
  if (!table) return ''

  const rows = table.querySelectorAll('tr')
  const csvRows: string[] = []

  rows.forEach((row) => {
    const cells = row.querySelectorAll('th, td')
    const values: string[] = []
    cells.forEach((cell) => {
      values.push(escapeCsvCell(cell.textContent ?? ''))
    })
    if (values.length > 0) {
      csvRows.push(values.join(','))
    }
  })

  return csvRows.join('\n')
}

export function HtmlTableToCsvTool() {
  const [html, setHtml] = useState('')
  const settings = useToolSettings('sow-html-table-to-csv-settings-v1', { autoConvert: true })

  const csv = useMemo(() => {
    if (!html.trim()) return ''
    return htmlTableToCsv(html)
  }, [html])

  const handleConvert = useCallback(() => {
    if (!html.trim()) {
      toast.error('Paste an HTML table first.')
      return
    }
    const output = htmlTableToCsv(html)
    if (output) {
      toast.success('Converted to CSV.')
    } else {
      toast.error('No table found in that HTML.')
    }
  }, [html])

  const handleDownload = useCallback(() => {
    if (!csv) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('html-table.csv'))
  }, [csv])

  const handleClear = useCallback(() => {
    setHtml('')
    toast.success('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your HTML never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="html-input">HTML Table</Label>
        <Textarea
          id="html-input"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          placeholder="<table><tr><th>Name</th><th>Age</th></tr><tr><td>Alice</td><td>30</td></tr></table>"
          className="min-h-44 font-mono text-sm"
          aria-describedby="html-help"
        />
        <p id="html-help" className="text-xs text-muted-foreground">
          Paste any HTML table markup. The first row with th or td becomes the header.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleConvert} className="min-h-11">
          Convert
        </Button>
        {csv && (
          <>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                copyWithFeedback(csv)
              }}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy CSV
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </>
        )}
        <Button variant="ghost" className="min-h-11" onClick={handleClear}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {csv && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>CSV Output</Label>
            <span className="text-xs text-muted-foreground">{csv.split('\n').length} rows</span>
          </div>
          <div className="rounded-md border bg-background p-3">
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all font-mono text-sm">
              {csv}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
