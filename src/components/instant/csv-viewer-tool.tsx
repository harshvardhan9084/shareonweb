'use client'

// CSV Viewer — open large CSV files as a fast table with frozen headers.
// Parses with FileReader + TextDecoder, renders rows with a sticky header row,
// supports keyword filtering, copy and download of visible rows. All on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { filter: '' }

interface CsvData {
  headers: string[]
  rows: string[][]
}

function parseCsv(text: string): CsvData {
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
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  const nonEmpty = rows.filter((r) => r.some((c) => c.trim() !== ''))
  if (nonEmpty.length === 0) return { headers: [], rows: [] }
  const headers = nonEmpty[0]
  const data = nonEmpty.slice(1)
  return { headers, rows: data }
}

function toCsv(rows: string[][]): string {
  return rows
    .map((r) =>
      r
        .map((c) => {
          if (c.includes(',') || c.includes('"') || c.includes('\n')) {
            return '"' + c.replace(/"/g, '""') + '"'
          }
          return c
        })
        .join(',')
    )
    .join('\n')
}

export function CsvViewerTool() {
  const [data, setData] = useState<CsvData | null>(null)
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('csv-viewer', DEFAULTS)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : ''
        const parsed = parseCsv(text)
        if (parsed.headers.length === 0) {
          toast.error('No rows found in that CSV.')
          setData(null)
          return
        }
        setData(parsed)
        set({ filter: '' })
        toast.success(`Loaded ${parsed.rows.length} rows.`)
      } catch {
        toast.error('Could not parse that file as CSV.')
        setData(null)
      }
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [set])

  const { pick, input } = useFilePick('.csv,text/csv,application/csv', false, false, handleFiles)

  const filteredRows = useCallback(() => {
    if (!data) return []
    const q = settings.filter.trim().toLowerCase()
    if (!q) return data.rows
    return data.rows.filter((r) => r.some((c) => c.toLowerCase().includes(q)))
  }, [data, settings.filter])

  const rows = filteredRows()

  const handleCopy = useCallback(async () => {
    if (!data || rows.length === 0) {
      toast.error('Nothing to copy.')
      return
    }
    const csvText = toCsv([data.headers, ...rows])
    const ok = await copyWithFeedback(csvText)
    if (!ok) toast.error('Copy failed.')
  }, [data, rows])

  const handleDownload = useCallback(() => {
    if (!data || rows.length === 0) {
      toast.error('Nothing to download.')
      return
    }
    const csvText = toCsv([data.headers, ...rows])
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' })
    const base = fileName.replace(/\.csv$/i, '') || 'csv'
    downloadBlob(blob, `${base}-filtered.csv`)
  }, [data, rows, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your file is read in this tab and never leaves your device." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label htmlFor="csv-file" className="mb-2 block">CSV File</Label>
          {input}
          <Button id="csv-file" variant="outline" onClick={pick} className="min-h-11 w-full sm:w-auto">
            Choose CSV file
          </Button>
        </div>
        {data && (
          <div className="flex-1">
            <Label htmlFor="filter-input" className="mb-2 block">Filter rows</Label>
            <Input
              id="filter-input"
              value={settings.filter}
              onChange={(e) => set({ filter: e.target.value })}
              placeholder="Type to filter…"
              className="min-h-11"
            />
          </div>
        )}
      </div>

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{fileName}</span>
            <span>·</span>
            <span>{data.rows.length} total rows</span>
            {settings.filter.trim() && (
              <>
                <span>·</span>
                <span>{rows.length} matching rows</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy} className="min-h-11">Copy rows</Button>
            <Button variant="outline" size="sm" onClick={handleDownload} className="min-h-11">Download CSV</Button>
          </div>

          <div ref={containerRef} className="max-h-96 overflow-auto rounded-md border border-border">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-background">
                <tr>
                  {data.headers.map((h, i) => (
                    <th key={i} className="border-b border-border bg-muted px-3 py-2 text-left font-semibold whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, ri) => (
                  <tr key={ri} className="odd:bg-background even:bg-muted/30">
                    {r.map((c, ci) => (
                      <td key={ci} className="border-b border-border px-3 py-2 whitespace-nowrap">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={data.headers.length} className="px-3 py-4 text-center text-muted-foreground">
                      No rows match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
