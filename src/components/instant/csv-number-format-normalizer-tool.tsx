'use client'

// CSV Number Normalizer — parses CSV, detects numeric columns, and normalizes
// them (thousand separators, decimal commas, leading zeros). Runs fully on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {}

type ColumnInfo = {
  index: number
  name: string
  kind: 'numeric' | 'mixed' | 'text'
  original: string[]
  normalized: string[]
}

function detectNumeric(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return false
  // Matches numbers with optional thousand separators, decimal commas or periods
  return /^[+-]?(\d{1,3}(?:[.,]\d{3})*|\d+)(?:[.,]\d+)?$/.test(trimmed)
}

function normalizeNumber(value: string): string {
  let s = value.trim()
  // Detect locale format: 1.234,56 (European) or 1,234.56 (US)
  const hasCommaDecimal = /,\d{1,2}$/.test(s) && /\.\d{3},/.test(s)
  if (hasCommaDecimal) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else {
    s = s.replace(/,/g, '')
  }
  // Strip leading zeros but keep at least one digit before decimal
  const parts = s.split('.')
  parts[0] = parts[0].replace(/^0+(?=\d)/, '')
  return parts.join('.')
}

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
      } else {
        field += ch
      }
    }
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''))
}

function buildCSV(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((field) => {
          if (field.includes(',') || field.includes('"') || field.includes('\n')) {
            return '"' + field.replace(/"/g, '""') + '"'
          }
          return field
        })
        .join(',')
    )
    .join('\n')
}

export function CsvNumberFormatNormalizerTool() {
  const [input, setInput] = useState('')
  const [columns, setColumns] = useState<ColumnInfo[]>([])
  const [hasRun, setHasRun] = useState(false)
  const [settings, set] = useToolSettings('csv-number-format-normalizer', DEFAULTS)

  const { pick, input: fileInput } = useFilePick('.csv,text/csv', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setInput(String(reader.result || ''))
      toast.success('CSV loaded')
    }
    reader.readAsText(file)
  })

  const analyze = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste CSV data or upload a file first.')
      return
    }
    const rows = parseCSV(input)
    if (rows.length < 2) {
      toast.error('Need at least a header row and one data row.')
      return
    }
    const header = rows[0]
    const dataRows = rows.slice(1)
    const cols: ColumnInfo[] = header.map((name, index) => {
      const values = dataRows.map((r) => r[index] ?? '')
      const nonEmpty = values.filter((v) => v.trim() !== '')
      if (nonEmpty.length === 0) return { index, name: name || `Col ${index + 1}`, kind: 'text' as const, original: values, normalized: values }
      const allNumeric = nonEmpty.every(detectNumeric)
      const someNumeric = nonEmpty.some(detectNumeric)
      if (allNumeric) {
        return { index, name: name || `Col ${index + 1}`, kind: 'numeric' as const, original: values, normalized: values.map(normalizeNumber) }
      }
      if (someNumeric) {
        return { index, name: name || `Col ${index + 1}`, kind: 'mixed' as const, original: values, normalized: values.map((v) => (detectNumeric(v) ? normalizeNumber(v) : v)) }
      }
      return { index, name: name || `Col ${index + 1}`, kind: 'text' as const, original: values, normalized: values }
    })
    setColumns(cols)
    setHasRun(true)
    toast.success(`Analyzed ${cols.length} columns`)
  }, [input])

  const exportCSV = useCallback(() => {
    if (!hasRun || columns.length === 0) {
      toast.error('Analyze your CSV first.')
      return
    }
    const rows = parseCSV(input)
    const header = rows[0]
    const dataRows = rows.slice(1)
    const newRows = [header, ...dataRows.map((r) => r.map((cell, i) => {
      const col = columns.find((c) => c.index === i)
      if (!col || col.kind === 'text') return cell
      const rowIdx = dataRows.indexOf(r)
      return col.normalized[rowIdx] ?? cell
    }))]
    const blob = new Blob([buildCSV(newRows)], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'normalized.csv')
  }, [input, columns, hasRun])

  const previewRows = useMemo(() => {
    if (!hasRun) return []
    const rows = parseCSV(input)
    return rows.slice(1, 4)
  }, [input, hasRun])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your CSV is parsed in this tab with the browser's own file and string APIs. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV data</Label>
        <Textarea
          id="csv-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste CSV here... or upload a file below"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={analyze} className="min-h-11">Normalize numbers</Button>
        <Button variant="outline" onClick={pick} className="min-h-11">Upload CSV</Button>
        <Button variant="outline" onClick={() => { setInput(''); setColumns([]); setHasRun(false) }} className="min-h-11">Clear</Button>
        {fileInput}
      </div>
      {hasRun && columns.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-medium">Detected columns</h2>
            <Badge variant="secondary">{columns.filter((c) => c.kind === 'numeric').length} numeric</Badge>
            <Badge variant="secondary">{columns.filter((c) => c.kind === 'mixed').length} mixed</Badge>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-2 text-left font-medium">Column</th>
                  <th className="p-2 text-left font-medium">Type</th>
                  <th className="p-2 text-left font-medium">Original (first 3 rows)</th>
                  <th className="p-2 text-left font-medium">Normalized preview</th>
                </tr>
              </thead>
              <tbody>
                {columns.map((col) => (
                  <tr key={col.index} className="border-t">
                    <td className="p-2 font-medium">{col.name}</td>
                    <td className="p-2">
                      <Badge variant={col.kind === 'mixed' ? 'destructive' : 'secondary'}>{col.kind}</Badge>
                    </td>
                    <td className="p-2 font-mono text-xs">
                      {previewRows.map((r, i) => (
                        <div key={i}>{r[col.index] ?? ''}</div>
                      ))}
                    </td>
                    <td className="p-2 font-mono text-xs">
                      {previewRows.map((r, i) => {
                        const rowIdx = previewRows.indexOf(r)
                        return <div key={i}>{col.normalized[rowIdx] ?? r[col.index] ?? ''}</div>
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportCSV} className="min-h-11">Download cleaned CSV</Button>
          </div>
        </div>
      )}
    </div>
  )
}
