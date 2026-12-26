'use client'

// TSV Converter — converts between TSV and CSV/JSON entirely in the browser.
// All parsing and serialization happens locally; nothing is sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Format = 'tsv' | 'csv' | 'json'

function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i++
        continue
      }
      field += ch
      i++
      continue
    }
    if (ch === '"') {
      inQuotes = true
      i++
      continue
    }
    if (ch === delimiter) {
      row.push(field)
      field = ''
      i++
      continue
    }
    if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      i++
      continue
    }
    if (ch === '\r') {
      if (text[i + 1] === '\n') {
        row.push(field)
        rows.push(row)
        row = []
        field = ''
        i += 2
        continue
      }
      field += ch
      i++
      continue
    }
    field += ch
    i++
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

function serializeDelimited(rows: string[][], delimiter: string): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          if (cell.includes('"') || cell.includes(delimiter) || cell.includes('\n') || cell.includes('\r')) {
            return '"' + cell.replace(/"/g, '""') + '"'
          }
          return cell
        })
        .join(delimiter),
    )
    .join('\n')
}

function parseJson(text: string): string[][] {
  const data: unknown = JSON.parse(text)
  if (Array.isArray(data)) {
    if (data.length === 0) return []
    if (typeof data[0] === 'object' && data[0] !== null && !Array.isArray(data[0])) {
      const headers = Object.keys(data[0] as Record<string, unknown>)
      const rows = data.map((item) => {
        const obj = item as Record<string, unknown>
        return headers.map((h) => {
          const v = obj[h]
          if (v === null || v === undefined) return ''
          if (typeof v === 'object') return JSON.stringify(v)
          return String(v)
        })
      })
      return [headers, ...rows]
    }
    return data.map((row) => {
      if (Array.isArray(row)) return row.map((c) => String(c))
      return [String(row)]
    })
  }
  throw new Error('JSON must be an array of arrays or objects')
}

function serializeJson(rows: string[][]): string {
  if (rows.length === 0) return '[]'
  const [headers, ...body] = rows
  if (headers.every((h) => h.trim() !== '')) {
    const arr = body.map((row) => {
      const obj: Record<string, string> = {}
      headers.forEach((h, i) => {
        obj[h] = row[i] ?? ''
      })
      return obj
    })
    return JSON.stringify(arr, null, 2)
  }
  return JSON.stringify(rows, null, 2)
}

function convert(input: string, from: Format, to: Format): string {
  if (!input.trim()) throw new Error('Input is empty')
  let rows: string[][]
  if (from === 'json') {
    rows = parseJson(input)
  } else {
    rows = parseDelimited(input, from === 'tsv' ? '\t' : ',')
  }
  if (rows.length === 0) throw new Error('No data found')
  if (to === 'json') return serializeJson(rows)
  return serializeDelimited(rows, to === 'tsv' ? '\t' : ',')
}

export function TsvConverterTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [from, setFrom] = useState<Format>('tsv')
  const [to, setTo] = useState<Format>('csv')
  const settings = useToolSettings('sow-tsv-converter-settings-v1', { autoRun: true })

  const run = useCallback(() => {
    try {
      setResult(convert(input, from, to))
    } catch (e) {
      setResult('')
      toast.error(e instanceof Error ? e.message : 'Conversion failed')
    }
  }, [input, from, to])

  const canRun = useMemo(() => input.trim().length > 0, [input])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tsv-from">Input format</Label>
          <Select
            id="tsv-from"
            value={from}
            onValueChange={(v) => setFrom(v as Format)}
            className="min-h-11"
          >
            <option value="tsv">TSV</option>
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tsv-to">Output format</Label>
          <Select
            id="tsv-to"
            value={to}
            onValueChange={(v) => setTo(v as Format)}
            className="min-h-11"
          >
            <option value="tsv">TSV</option>
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tsv-input">Input data</Label>
        <Textarea
          id="tsv-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={from === 'tsv' ? 'col1\tcol2\tcol3\nval1\tval2\tval3' : from === 'csv' ? 'col1,col2,col3\nval1,val2,val3' : '[{"col1":"val1"}]'}
          rows={8}
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11" disabled={!canRun}>
          <ArrowRightLeft className="mr-2 size-4" />
          Convert
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            setInput('')
            setResult('')
          }}
        >
          <Trash2 className="mr-2 size-4" />
          Clear
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Result</Label>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                <Copy className="mr-2 size-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => {
                  const ext = to === 'json' ? 'json' : to === 'csv' ? 'csv' : 'tsv'
                  downloadBlob(
                    new Blob([result], { type: 'text/plain;charset=utf-8' }),
                    safeFilename(`converted.${ext}`),
                  )
                }}
              >
                <Download className="mr-2 size-4" />
                Download
              </Button>
            </div>
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}
