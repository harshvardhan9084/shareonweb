'use client'

// CSV Head/Tail View — reads only the first and last 100 rows of a CSV
// for a fast preview, plus a spot-check mode sampling every 1,000th row.
// All parsing happens in the browser with FileReader; no uploads.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { view: 'head' as 'head' | 'tail' | 'spot' }

interface CsvChunk {
  headers: string[]
  rows: string[][]
  totalRows: number
  columns: string[]
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ }
        else inQuotes = false
      } else field += ch
    } else {
      if (ch === '"') inQuotes = true
      else if (ch === ',') { row.push(field); field = '' }
      else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = '' }
      else if (ch === '\r') { /* skip */ }
      else field += ch
    }
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(c => c.trim() !== ''))
}

export function DataCsvHeadTailTool() {
  const [file, setFile] = useState<File | null>(null)
  const [head, setHead] = useState<CsvChunk | null>(null)
  const [tail, setTail] = useState<CsvChunk | null>(null)
  const [spot, setSpot] = useState<CsvChunk | null>(null)
  const [settings, set] = useToolSettings('data-csv-head-tail', DEFAULTS)

  const { pick, input } = useFilePick('.csv,text/csv', false, false, async (files) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    try {
      const text = await f.text()
      const allRows = parseCsv(text)
      if (allRows.length < 2) {
        toast.error('CSV needs at least a header and one row.')
        return
      }
      const headers = allRows[0]
      const dataRows = allRows.slice(1)
      const totalRows = dataRows.length

      const headRows = dataRows.slice(0, 100)
      const tailRows = dataRows.slice(Math.max(0, totalRows - 100))
      const spotRows = dataRows.filter((_, idx) => (idx + 1) % 1000 === 0)

      const makeChunk = (rows: string[][]): CsvChunk => ({
        headers,
        rows,
        totalRows,
        columns: headers,
      })

      setHead(makeChunk(headRows))
      setTail(makeChunk(tailRows))
      setSpot(makeChunk(spotRows))
      toast.success(`Loaded ${totalRows.toLocaleString()} rows`)
    } catch {
      toast.error('Could not read that CSV file.')
    }
  })

  const active = useMemo(() => {
    if (settings.view === 'tail') return tail
    if (settings.view === 'spot') return spot
    return head
  }, [settings.view, head, tail, spot])

  const exportCsv = useCallback((chunk: CsvChunk | null, filename: string) => {
    if (!chunk) return
    const lines = [chunk.headers.join(',')]
    for (const r of chunk.rows) lines.push(r.join(','))
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    downloadBlob(blob, filename)
  }, [])

  const downloadFiles = useMemo(() => {
    const files: { name: string; blob: Blob }[] = []
    if (head) {
      const lines = [head.headers.join(',')]
      for (const r of head.rows) lines.push(r.join(','))
      files.push({ name: 'head.csv', blob: new Blob([lines.join('\n')], { type: 'text/csv' }) })
    }
    if (tail) {
      const lines = [tail.headers.join(',')]
      for (const r of tail.rows) lines.push(r.join(','))
      files.push({ name: 'tail.csv', blob: new Blob([lines.join('\n')], { type: 'text/csv' }) })
    }
    return files
  }, [head, tail])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your CSV is read in this tab with FileReader and never leaves your device." />
      {input}
      <div className="flex flex-wrap gap-3">
        <Button onClick={pick} className="min-h-11">
          {file ? 'Choose another CSV' : 'Upload CSV'}
        </Button>
        {file && <span className="text-sm text-muted-foreground self-center">{file.name}</span>}
      </div>

      {active && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="space-y-1">
              <Label htmlFor="view-select">View</Label>
              <Select value={settings.view} onValueChange={(v) => set({ view: v as 'head' | 'tail' | 'spot' })}>
                <SelectTrigger id="view-select" className="min-h-11 w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="head">Head (first 100)</SelectItem>
                  <SelectItem value="tail">Tail (last 100)</SelectItem>
                  <SelectItem value="spot">Spot-check (every 1,000th)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-muted-foreground">
              {active.totalRows.toLocaleString()} total rows · {active.columns.length} columns
            </div>
          </div>

          <div className="rounded-md border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted">
                    {active.headers.map((h, i) => (
                      <th key={i} className="px-3 py-2 text-left font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {active.rows.slice(0, 20).map((r, i) => (
                    <tr key={i} className="border-b last:border-0">
                      {r.map((c, j) => (
                        <td key={j} className="px-3 py-2 whitespace-nowrap max-w-64 truncate">{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {active.rows.length > 20 && (
              <div className="px-3 py-2 text-xs text-muted-foreground border-t">
                Showing first 20 of {active.rows.length} rows in this chunk
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => exportCsv(head, 'head.csv')}>
              Download head
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => exportCsv(tail, 'tail.csv')}>
              Download tail
            </Button>
            {downloadFiles.length > 0 && <DownloadAllButton files={downloadFiles} archiveName="head-tail.zip" />}
          </div>
        </>
      )}
    </div>
  )
}
