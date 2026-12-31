'use client'

// CSV to HTML Table — parses CSV text in the browser and generates a clean,
// styled HTML table. All parsing and rendering happen in this tab, so no
// data ever leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  includeHeader: true,
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let currentRow: string[] = []
  let current = ''
  let inQuotes = false
  const delimiter = text.includes(';') ? ';' : text.includes('\t') ? '\t' : ','

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === delimiter && !inQuotes) {
      currentRow.push(current.trim())
      current = ''
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && text[i + 1] === '\n') i++
      currentRow.push(current.trim())
      current = ''
      if (currentRow.some((cell) => cell !== '')) rows.push(currentRow)
      currentRow = []
    } else {
      current += char
    }
  }
  currentRow.push(current.trim())
  if (currentRow.some((cell) => cell !== '')) rows.push(currentRow)
  return rows
}

function escapeHTML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function generateHTML(rows: string[][], includeHeader: boolean): string {
  const header = includeHeader && rows.length > 0 ? rows[0] : null
  const body = includeHeader && rows.length > 0 ? rows.slice(1) : rows
  const headerHTML = header
    ? `<thead>\n<tr>${header.map((cell) => `    <th>${escapeHTML(cell)}</th>`).join('\n')}\n  </tr>\n</thead>`
    : ''
  const bodyHTML = body
    .map(
      (row) =>
        `  <tr>${row.map((cell) => `    <td>${escapeHTML(cell)}</td>`).join('\n')}\n  </tr>`
    )
    .join('\n')
  return `<table>\n${headerHTML}\n<tbody>\n${bodyHTML}\n</tbody>\n</table>`
}

export function CsvToHtmlTableTool() {
  const [csv, setCsv] = useState('')
  const [html, setHtml] = useState('')
  const [rows, setRows] = useState<string[][]>([])
  const [settings, set] = useToolSettings('csv-to-html-table', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = csv.trim()
    if (!trimmed) {
      toast.error('Paste some CSV first.')
      return
    }
    const parsed = parseCSV(trimmed)
    if (parsed.length === 0) {
      toast.error('No rows found in that CSV.')
      return
    }
    setRows(parsed)
    const output = generateHTML(parsed, settings.includeHeader)
    setHtml(output)
    toast.success('HTML table generated.')
  }, [csv, settings.includeHeader])

  const download = useCallback(() => {
    if (!html) return
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    downloadBlob(blob, 'table.html')
  }, [html])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your CSV is parsed entirely in this tab and never leaves your device." />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="csv-input">CSV input</Label>
          <TwoStepClear question="Clear the CSV input?" onErase={() => { setCsv(''); setRows([]); setHtml('') }} />
        </div>
        <Textarea
          id="csv-input"
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder={`Name,Age,City\nAlice,30,New York\nBob,25,London`}
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11">Generate table</Button>
        <Button variant="outline" onClick={download} disabled={!html} className="min-h-11">Download HTML</Button>
        <Button variant="outline" onClick={() => copyWithFeedback(html)} disabled={!html} className="min-h-11">Copy HTML</Button>
      </div>

      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">Live preview</h3>
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                {settings.includeHeader && rows.length > 0 && (
                  <thead>
                    <tr className="border-b bg-muted">
                      {rows[0].map((cell, i) => (
                        <th key={i} className="px-4 py-2 text-left font-medium">{cell}</th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {(settings.includeHeader ? rows.slice(1) : rows).map((row, i) => (
                    <tr key={i} className="border-b last:border-0 odd:bg-background even:bg-muted/50">
                      {row.map((cell, j) => (
                        <td key={j} className="px-4 py-2">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">Generated HTML</h3>
            <pre className="max-h-64 overflow-auto rounded-md border bg-background p-4 text-xs">
              <code>{html}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
