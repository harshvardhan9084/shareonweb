'use client'

// Column Reorderer — reorder, rename, or drop CSV columns visually.
// All parsing and transformation happens on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface CsvRow {
  values: string[]
}

interface CsvData {
  headers: string[]
  rows: CsvRow[]
}

function parseCsv(text: string): CsvData {
  const rows: string[][] = []
  let current = ''
  let row: string[] = []
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          current += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        current += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        row.push(current)
        current = ''
      } else if (ch === '\n') {
        row.push(current)
        rows.push(row)
        row = []
        current = ''
      } else if (ch === '\r') {
        // ignore
      } else {
        current += ch
      }
    }
  }
  if (current.length > 0 || row.length > 0) {
    row.push(current)
    rows.push(row)
  }
  const filtered = rows.filter((r) => r.some((c) => c.trim() !== ''))
  if (filtered.length === 0) return { headers: [], rows: [] }
  const headers = filtered[0].map((h) => h.trim())
  const dataRows = filtered.slice(1).map((r) => ({ values: r }))
  return { headers, rows: dataRows }
}

function toCsv(data: CsvData, order: number[], names: string[]): string {
  const lines: string[] = []
  lines.push(order.map((i) => `"${names[i].replace(/"/g, '""')}"`).join(','))
  for (const row of data.rows) {
    lines.push(order.map((i) => {
      const v = row.values[i] ?? ''
      return `"${v.replace(/"/g, '""')}"`
    }).join(','))
  }
  return lines.join('\n')
}

export function ColumnReordererTool() {
  const [data, setData] = useState<CsvData | null>(null)
  const [order, setOrder] = useState<number[]>([])
  const [names, setNames] = useState<string[]>([])
  const [fileName, setFileName] = useState('')
  const settings = useToolSettings('sow-column-reorderer-settings-v1', {})

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      if (!text.trim()) {
        toast.error('The selected file is empty.')
        return
      }
      const parsed = parseCsv(text)
      if (parsed.headers.length === 0) {
        toast.error('No valid CSV columns found.')
        return
      }
      setData(parsed)
      setOrder(parsed.headers.map((_, i) => i))
      setNames([...parsed.headers])
      setFileName(file.name)
      toast.success(`Loaded ${parsed.headers.length} columns from ${formatBytes(file.size)}.`)
    }
    reader.onerror = () => {
      toast.error('Could not read that file.')
    }
    reader.readAsText(file)
  }, [])

  const moveColumn = useCallback((index: number, dir: -1 | 1) => {
    setOrder((prev) => {
      const next = [...prev]
      const pos = next.indexOf(index)
      const target = pos + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[pos], next[target]] = [next[target], next[pos]]
      return next
    })
  }, [])

  const dropColumn = useCallback((index: number) => {
    setOrder((prev) => prev.filter((i) => i !== index))
  }, [])

  const renameColumn = useCallback((index: number, value: string) => {
    setNames((prev) => {
      const next = [...prev]
      next[index] = value
      return next
    })
  }, [])

  const csv = useMemo(() => {
    if (!data) return ''
    return toCsv(data, order, names)
  }, [data, order, names])

  const handleDownload = useCallback(() => {
    if (!csv) return
    const base = fileName ? fileName.replace(/\.csv$/i, '') : 'columns'
    downloadBlob(new Blob([csv], { type: 'text/csv' }), safeFilename(`${base}-reordered.csv`))
  }, [csv, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All CSV parsing and transformation happens in this tab. Nothing is uploaded." />
      {!data ? (
        <DropZone accept=".csv,text/csv" onFile={handleFile} label="Drop a CSV file here or click to browse" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Label className="text-sm text-muted-foreground">
              {data.headers.length} columns, {data.rows.length} rows
            </Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => {
              setData(null)
              setOrder([])
              setNames([])
              setFileName('')
            }}>
              New file
            </Button>
          </div>
          <div className="space-y-2">
            {order.map((colIndex, pos) => (
              <div key={colIndex} className="flex items-center gap-2 rounded-md border bg-background p-2">
                <span className="w-6 text-center text-sm text-muted-foreground">{pos + 1}</span>
                <Input
                  value={names[colIndex]}
                  onChange={(e) => renameColumn(colIndex, e.target.value)}
                  aria-label={`Column ${pos + 1} name`}
                  className="min-h-11 flex-1"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => moveColumn(colIndex, -1)}
                  disabled={pos === 0}
                  aria-label="Move column up"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => moveColumn(colIndex, 1)}
                  disabled={pos === order.length - 1}
                  aria-label="Move column down"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11 text-destructive"
                  onClick={() => dropColumn(colIndex)}
                  aria-label="Drop column"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <div className="max-h-48 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted">
                  {order.map((colIndex) => (
                    <th key={colIndex} className="px-3 py-2 text-left font-medium">
                      {names[colIndex] || '—'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.slice(0, 5).map((row, i) => (
                  <tr key={i} className="border-b last:border-0">
                    {order.map((colIndex) => (
                      <td key={colIndex} className="px-3 py-2">
                        {row.values[colIndex] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11 flex-1 sm:flex-none" onClick={() => copyWithFeedback(csv)}>
              <Copy className="mr-2 h-4 w-4" /> Copy CSV
            </Button>
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
