'use client'

// CSV to Markdown — converts CSV text into Markdown tables with optional
// column alignment. All parsing happens in the browser using plain string
// operations, so no data ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { align: 'left' }

type Align = 'left' | 'center' | 'right'

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        row.push(field)
        field = ''
      } else if (ch === '\n') {
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      } else if (ch === '\r') {
        // skip carriage returns
      } else {
        field += ch
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

function escapeCell(cell: string): string {
  return cell.replace(/\|/g, '\\|').replace(/\n/g, '<br>')
}

function alignMarker(align: Align): string {
  if (align === 'center') return ':---:'
  if (align === 'right') return '---:'
  return '---'
}

export function CsvToMarkdownTool() {
  const [csv, setCsv] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('csv-to-markdown', DEFAULTS)

  const convert = useCallback(() => {
    const trimmed = csv.trim()
    if (!trimmed) {
      toast.error('Paste some CSV data first.')
      return
    }

    const rows = parseCSV(trimmed)
    if (rows.length === 0) {
      toast.error('No valid CSV rows found.')
      return
    }

    const maxCols = Math.max(...rows.map((r) => r.length))
    const padded = rows.map((r) => {
      const cells = [...r]
      while (cells.length < maxCols) cells.push('')
      return cells
    })

    const header = padded[0].map(escapeCell).join(' | ')
    const sep = padded[0].map(() => alignMarker(settings.align as Align)).join(' | ')
    const body = padded.slice(1).map((r) => r.map(escapeCell).join(' | '))
    const md = ['| ' + header + ' |', '| ' + sep + ' |', ...body.map((r) => '| ' + r + ' |')].join('\n')

    setResult(md)
  }, [csv, settings.align])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/markdown' })
    downloadBlob(blob, 'table.md')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV data</Label>
        <textarea
          id="csv-input"
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder="name,age,city&#10;Alice,30,New York&#10;Bob,25,London"
          className="min-h-40 w-full rounded-md border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring min-h-11"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Label htmlFor="align-select">Column alignment</Label>
          <Select value={settings.align} onValueChange={(v) => set({ align: v })}>
            <SelectTrigger id="align-select" className="min-h-11 w-full sm:w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={convert} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
      </div>

      {result && (
        <div className="space-y-3">
          <Label>Markdown output</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm">{result}</pre>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={download}>
              Download .md
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
