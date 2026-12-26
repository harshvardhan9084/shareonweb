'use client'

// CSV Viewer — parses a CSV file locally and renders it as a table with
// frozen headers, live search, copy, and download. All parsing uses plain
// browser APIs; no data leaves this device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { Copy, Download, FileSearch, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, DropZone, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Row = string[]

function parseCSV(text: string): Row[] {
  const rows: Row[] = []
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
        // ignore; handled by \n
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

export function CsvViewerTool() {
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [query, setQuery] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [settings, setSettings] = useToolSettings('csv-viewer', { delimiter: ',' })

  const loadFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      if (!text.trim()) {
        toast.error('That file is empty.')
        return
      }
      const parsed = parseCSV(text)
      if (parsed.length === 0) {
        toast.error('No rows found in this CSV.')
        return
      }
      setRows(parsed)
      setFileName(file.name)
      setQuery('')
      toast.success(`Loaded ${parsed.length.toLocaleString()} rows.`)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [])

  const filteredRows = useMemo(() => {
    if (!query.trim()) return rows
    const q = query.toLowerCase()
    return rows.filter(r => r.some(c => c.toLowerCase().includes(q)))
  }, [rows, query])

  const header = rows[0] || []
  const body = filteredRows.slice(1)

  const copyTable = useCallback(() => {
    const text = filteredRows.map(r => r.join(',')).join('\n')
    if (!text) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(text)
  }, [filteredRows])

  const downloadCSV = useCallback(() => {
    if (filteredRows.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const text = filteredRows.map(r => r.map(c => /[,"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join(',')).join('\n')
    const base = safeFilename(fileName.replace(/\.csv$/i, '') || 'table')
    const name = query ? `${base}-filtered.csv` : `${base}.csv`
    downloadBlob(new Blob([text], { type: 'text/csv' }), name)
  }, [filteredRows, fileName, query])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV never leaves this device." />
      <DropZone
        onFiles={(files) => {
          const file = files[0]
          if (file) loadFile(file)
        }}
        accept=".csv,text/csv"
        className="min-h-24"
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="csv-file">CSV file</Label>
          <Input
            id="csv-file"
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="min-h-11 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) loadFile(file)
            }}
          />
        </div>
        {rows.length > 0 && (
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => {
              setRows([])
              setFileName('')
              setQuery('')
              if (fileInputRef.current) fileInputRef.current.value = ''
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Clear
          </Button>
        )}
      </div>
      {rows.length > 0 && (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1 space-y-2">
              <Label htmlFor="csv-search">Search rows</Label>
              <Input
                id="csv-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type to filter…"
                className="min-h-11"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" className="min-h-11" onClick={copyTable}>
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button className="min-h-11" onClick={downloadCSV}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Showing {body.length.toLocaleString()} of {Math.max(0, rows.length - 1).toLocaleString()} data rows
            {query && ` (filtered by “${query}”)`}
            {fileName && ` · ${fileName}`}
          </p>
          <div className="max-h-96 overflow-auto rounded-md border border-border">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-background">
                <tr>
                  {header.map((cell, i) => (
                    <th key={i} className="border-b border-r border-border bg-muted px-3 py-2 text-left font-medium last:border-r-0">
                      {cell || `Column ${i + 1}`}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.length === 0 ? (
                  <tr>
                    <td colSpan={Math.max(1, header.length)} className="px-3 py-8 text-center text-muted-foreground">
                      <FileSearch className="mx-auto mb-2 h-6 w-6" />
                      No rows match your search.
                    </td>
                  </tr>
                ) : (
                  body.map((row, r) => (
                    <tr key={r} className="odd:bg-background even:bg-muted/40 hover:bg-muted/60">
                      {header.map((_, c) => (
                        <td key={c} className="border-b border-r border-border px-3 py-2 align-top last:border-r-0">
                          {row[c] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}