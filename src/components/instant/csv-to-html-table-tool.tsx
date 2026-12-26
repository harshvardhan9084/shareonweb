'use client'

// CSV to HTML Table — converts CSV text into a clean, styled HTML table.
// All parsing and rendering happens in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CsvToHtmlTableTool() {
  const [csv, setCsv] = useState('')
  const [settings, setSettings] = useToolSettings('csv-to-html-table', {
    delimiter: ',',
    hasHeader: true,
  })

  const delimiter = settings.delimiter
  const hasHeader = settings.hasHeader

  const parseCSV = useCallback((text: string, delim: string): string[][] => {
    const rows: string[][] = []
    let row: string[] = []
    let field = ''
    let inQuotes = false

    for (let i = 0; i < text.length; i++) {
      const char = text[i]
      const next = text[i + 1]

      if (inQuotes) {
        if (char === '"') {
          if (next === '"') {
            field += '"'
            i++
          } else {
            inQuotes = false
          }
        } else {
          field += char
        }
      } else {
        if (char === '"') {
          inQuotes = true
        } else if (char === delim) {
          row.push(field)
          field = ''
        } else if (char === '\n' || char === '\r') {
          if (char === '\r' && next === '\n') {
            i++
          }
          row.push(field)
          field = ''
          if (row.some((c) => c.trim() !== '')) {
            rows.push(row)
          }
          row = []
        } else {
          field += char
        }
      }
    }

    row.push(field)
    if (row.some((c) => c.trim() !== '')) {
      rows.push(row)
    }

    return rows
  }, [])

  const tableData = useMemo(() => {
    if (!csv.trim()) return null
    const rows = parseCSV(csv, delimiter)
    if (rows.length === 0) return null
    return rows
  }, [csv, delimiter, parseCSV])

  const htmlOutput = useMemo(() => {
    if (!tableData) return ''

    const headerRows = hasHeader && tableData.length > 0 ? tableData[0] : []
    const bodyRows = hasHeader ? tableData.slice(1) : tableData

    const escapeHtml = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')

    const thead = hasHeader && headerRows.length > 0
      ? `<thead>\n<tr>${headerRows.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>\n</thead>`
      : ''

    const tbody = bodyRows
      .map(
        (r) =>
          `<tr>${r
            .map((c) => `<td>${escapeHtml(c)}</td>`)
            .join('')}</tr>`
      )
      .join('\n')

    return `<table>\n${thead}${thead ? '\n' : ''}<tbody>\n${tbody}\n</tbody>\n</table>`
  }, [tableData, hasHeader])

  const fullHtml = useMemo(() => {
    if (!htmlOutput) return ''
    return `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>CSV Table</title>\n<style>\n  body { font-family: system-ui, -apple-system, sans-serif; padding: 2rem; background: #f9fafb; }\n  table { border-collapse: collapse; width: 100%; background: white; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }\n  th, td { padding: 0.75rem 1rem; text-align: left; border-bottom: 1px solid #e5e7eb; }\n  th { background: #f3f4f6; font-weight: 600; }\n  tr:hover { background: #f9fafb; }\n  @media (max-width: 640px) { th, td { padding: 0.5rem; } }\n</style>\n</head>\n<body>\n${htmlOutput}\n</body>\n</html>`
  }, [htmlOutput])

  const handleDownload = useCallback(() => {
    if (!fullHtml) {
      toast.error('Enter some CSV first.')
      return
    }
    const blob = new Blob([fullHtml], { type: 'text/html' })
    downloadBlob(blob, safeFilename('csv-table.html'))
    toast.success('HTML table downloaded.')
  }, [fullHtml])

  const handleCopy = useCallback(() => {
    if (!fullHtml) {
      toast.error('Enter some CSV first.')
      return
    }
    copyWithFeedback(fullHtml, 'HTML copied.')
  }, [fullHtml])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV input</Label>
        <Textarea
          id="csv-input"
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder={'name,role,location\nAda Lovelace,Mathematician,London\nAlan Turing,Computer Scientist,Manchester'}
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="delimiter">Delimiter</Label>
          <Select
            id="delimiter"
            value={delimiter}
            onValueChange={(v) => settings.update({ delimiter: v })}
          >
            <option value=",">Comma (,)</option>
            <option value="\t">Tab</option>
            <option value=";">Semicolon (;)</option>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="has-header"
            checked={hasHeader}
            onCheckedChange={(v) => settings.update({ hasHeader: v })}
          />
          <Label htmlFor="has-header">First row is header</Label>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" />
          Copy HTML
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download .html
        </Button>
      </div>

      {htmlOutput && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div
            className="overflow-x-auto rounded-md border bg-background p-4"
            dangerouslySetInnerHTML={{ __html: htmlOutput }}
          />
        </div>
      )}
    </div>
  )
}
