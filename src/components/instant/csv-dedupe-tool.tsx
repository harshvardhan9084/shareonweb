'use client'

// CSV Dedupe — removes duplicate rows from CSV data, either by the whole row or by
// selected key columns. Everything runs in the browser; no data is sent anywhere.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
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
        // skip
      } else {
        field += ch
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter(r => r.some(c => c.trim() !== ''))
}

function toCSV(rows: string[][]): string {
  return rows.map(row =>
    row.map(field => {
      if (field.includes(',') || field.includes('"') || field.includes('\n')) {
        return '"' + field.replace(/"/g, '""') + '"'
      }
      return field
    }).join(',')
  ).join('\n')
}

export function CsvDedupeTool() {
  const [input, setInput] = useState('')
  const [wholeRow, setWholeRow] = useState(true)
  const [selectedCols, setSelectedCols] = useState<number[]>([])
  const [settings, setSettings] = useToolSettings('csv-dedupe', { wholeRow: true, selectedCols: [] as number[] })

  const parsed = useMemo(() => parseCSV(input), [input])
  const header = useMemo(() => (parsed.length > 0 ? parsed[0] : []), [parsed])

  useEffect(() => {
    setWholeRow(settings.wholeRow)
    setSelectedCols(settings.selectedCols)
  }, [settings])

  const deduped = useMemo(() => {
    if (parsed.length <= 1) return parsed
    const dataRows = parsed.slice(1)
    const seen = new Set<string>()
    const out: string[][] = [parsed[0]]
    for (const row of dataRows) {
      let key: string
      if (wholeRow) {
        key = JSON.stringify(row)
      } else {
        key = selectedCols.map(i => row[i] ?? '').join('\u0000')
      }
      if (!seen.has(key)) {
        seen.add(key)
        out.push(row)
      }
    }
    return out
  }, [parsed, wholeRow, selectedCols])

  const resultText = useMemo(() => toCSV(deduped), [deduped])

  const toggleCol = useCallback((idx: number) => {
    setSelectedCols(prev => {
      const next = prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx].sort((a, b) => a - b)
      settings.selectedCols = next
      return next
    })
  }, [settings])

  const handleWholeRow = useCallback((checked: boolean) => {
    setWholeRow(checked)
    settings.wholeRow = checked
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!resultText) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(resultText, safeFilename('deduped.csv'), 'text/csv')
  }, [resultText])

  const handleClear = useCallback(() => {
    setInput('')
    setSelectedCols([])
    setWholeRow(true)
  }, [])

  const removedCount = Math.max(0, parsed.length - deduped.length)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">Paste CSV data</Label>
        <Textarea
          id="csv-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="column1,column2,column3\nvalue1,value2,value3\n..."
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Checkbox id="whole-row" checked={wholeRow} onCheckedChange={handleWholeRow} />
          <Label htmlFor="whole-row" className="text-sm font-normal">Dedupe by whole row</Label>
        </div>
        {!wholeRow && header.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Select key columns">
            {header.map((col, idx) => (
              <button
                key={idx}
                onClick={() => toggleCol(idx)}
                className={`min-h-11 rounded-md border px-3 text-sm transition-colors ${
                  selectedCols.includes(idx)
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background hover:bg-accent'
                }`}
                aria-pressed={selectedCols.includes(idx)}
              >
                {col}
              </button>
            ))}
          </div>
        )}
        {!wholeRow && selectedCols.length === 0 && (
          <Badge variant="secondary" className="min-h-11 px-3">Select at least one column</Badge>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleDownload} disabled={!resultText} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <Button
          variant="outline"
          onClick={() => copyWithFeedback(resultText)}
          disabled={!resultText}
          className="min-h-11"
        >
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="ghost" size="sm" onClick={handleClear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
      {parsed.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Result</h3>
            <span className="text-xs text-muted-foreground">
              {deduped.length - 1} rows · {removedCount > 0 ? `${removedCount} removed` : 'no duplicates found'}
            </span>
          </div>
          <div className="max-h-64 overflow-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr>
                  {header.map((h, i) => (
                    <th key={i} className="border-b border-border px-3 py-2 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {deduped.slice(1, 101).map((row, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    {row.map((cell, j) => (
                      <td key={j} className="px-3 py-2">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {deduped.length > 101 && (
              <p className="border-t border-border p-2 text-center text-xs text-muted-foreground">
                Showing first 100 rows of {deduped.length - 1}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
