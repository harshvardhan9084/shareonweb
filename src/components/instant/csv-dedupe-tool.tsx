'use client'

// CSV Dedupe — removes duplicate rows from CSV data by whole row or chosen
// key columns. Everything runs locally in the browser with plain JS APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'row' as 'row' | 'column', hasHeader: true }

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
        // skip carriage return
      } else {
        field += ch
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

function toCSV(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
            return '"' + cell.replace(/"/g, '""') + '"'
          }
          return cell
        })
        .join(',')
    )
    .join('\n')
}

export function CsvDedupeTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [removed, setRemoved] = useState(0)
  const [keyColumn, setKeyColumn] = useState(0)
  const [settings, set] = useToolSettings('csv-dedupe', DEFAULTS)

  const parsedRows = useMemo(() => {
    if (!input.trim()) return []
    try {
      return parseCSV(input)
    } catch {
      return []
    }
  }, [input])

  const headerRow = useMemo(() => {
    if (settings.hasHeader && parsedRows.length > 0) return parsedRows[0]
    return []
  }, [parsedRows, settings.hasHeader])

  const dataRows = useMemo(() => {
    return settings.hasHeader ? parsedRows.slice(1) : parsedRows
  }, [parsedRows, settings.hasHeader])

  const maxColumns = useMemo(() => {
    return Math.max(1, ...dataRows.map((r) => r.length))
  }, [dataRows])

  const dedupe = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste or upload a CSV first.')
      return
    }
    if (dataRows.length === 0) {
      toast.error('No data rows found in the CSV.')
      return
    }

    const seen = new Set<string>()
    const uniqueRows: string[][] = []

    for (const row of dataRows) {
      let key: string
      if (settings.mode === 'row') {
        key = JSON.stringify(row)
      } else {
        const col = Math.min(keyColumn, row.length - 1)
        key = row[col] ?? ''
      }
      if (!seen.has(key)) {
        seen.add(key)
        uniqueRows.push(row)
      }
    }

    const outputRows = settings.hasHeader ? [headerRow, ...uniqueRows] : uniqueRows
    const output = toCSV(outputRows)
    setResult(output)
    setRemoved(dataRows.length - uniqueRows.length)
    toast.success(`Removed ${dataRows.length - uniqueRows.length} duplicate row${dataRows.length - uniqueRows.length === 1 ? '' : 's'}.`)
  }, [input, dataRows, headerRow, keyColumn, settings])

  const handleFile = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setInput(String(reader.result ?? ''))
      setResult(null)
      toast.success('CSV loaded from file.')
    }
    reader.readAsText(file)
  }, [])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'deduped.csv')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="CSV parsing and deduplication run entirely in this tab. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV input</Label>
        <Textarea
          id="csv-input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            setResult(null)
          }}
          placeholder="Paste CSV data here…"
          rows={8}
          className="min-h-11 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="mode-select">Dedupe by</Label>
          <Select
            value={settings.mode}
            onValueChange={(v) => set({ mode: v as 'row' | 'column' })}
          >
            <SelectTrigger id="mode-select" className="min-h-11 w-44">
              <span>{settings.mode === 'row' ? 'Whole row' : 'Key column'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="row">Whole row</SelectItem>
              <SelectItem value="column">Key column</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.mode === 'column' && (
          <div className="space-y-2">
            <Label htmlFor="key-column-select">Key column</Label>
            <Select
              value={String(keyColumn)}
              onValueChange={(v) => setKeyColumn(Number(v))}
            >
              <SelectTrigger id="key-column-select" className="min-h-11 w-44">
                <span>
                  {headerRow[keyColumn] || `Column ${keyColumn + 1}`}
                </span>
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: maxColumns }, (_, i) => (
                  <SelectItem key={i} value={String(i)}>
                    {headerRow[i] || `Column ${i + 1}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            id="has-header"
            type="checkbox"
            checked={settings.hasHeader}
            onChange={(e) => set({ hasHeader: e.target.checked })}
            className="h-4 w-4"
          />
          <Label htmlFor="has-header" className="text-sm">First row is header</Label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={dedupe} className="min-h-11">
          Dedupe
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            const inputEl = document.createElement('input')
            inputEl.type = 'file'
            inputEl.accept = '.csv,text/csv'
            inputEl.onchange = () => {
              const file = inputEl.files?.[0]
              if (file) handleFile([file])
            }
            inputEl.click()
          }}
        >
          Load CSV file
        </Button>
        <TwoStepClear
          question="Clear all input and results?"
          onErase={() => {
            setInput('')
            setResult(null)
            setRemoved(0)
          }}
        />
      </div>

      {result !== null && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {removed > 0
                ? `Removed ${removed} duplicate row${removed === 1 ? '' : 's'}.`
                : 'No duplicates found.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={download}
            >
              Download CSV
            </Button>
          </div>
          <pre className="max-h-64 overflow-auto rounded-lg border bg-background p-3 text-xs font-mono whitespace-pre-wrap break-all">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}