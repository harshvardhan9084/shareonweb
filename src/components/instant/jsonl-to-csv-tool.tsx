'use client'

// JSONL to CSV — flattens JSON Lines into a CSV table entirely in the browser.
// Each line becomes a row; every unique key across lines becomes a column.
// Nested objects are flattened with dot-notation headers.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, FileJson, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, DropZone, DownloadAllButton, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Flattened {
  [key: string]: string
}

function flatten(obj: unknown, prefix = '', out: Flattened = {}): Flattened {
  if (obj === null || obj === undefined) return out
  if (typeof obj !== 'object') {
    out[prefix] = String(obj)
    return out
  }
  if (Array.isArray(obj)) {
    out[prefix] = JSON.stringify(obj)
    return out
  }
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      flatten(value, path, out)
    } else {
      out[path] = value === null ? '' : String(value)
    }
  }
  return out
}

function toCSV(rows: Flattened[]): string {
  if (rows.length === 0) return ''
  const allKeys = Array.from(new Set(rows.flatMap((r) => Object.keys(r))))
  const escape = (v: string) => {
    if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`
    return v
  }
  const lines = [allKeys.map(escape).join(',')]
  for (const row of rows) {
    lines.push(allKeys.map((k) => escape(row[k] ?? '')).join(','))
  }
  return lines.join('\n')
}

export function JsonlToCsvTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [fileName, setFileName] = useState('')
  const [hasRun, setHasRun] = useState(false)
  const settings = useToolSettings('jsonl-to-csv-settings-v1', { header: true })

  const pickFile = useFilePick((file) => {
    file.text().then((text) => {
      setInput(text)
      setFileName(file.name)
    })
  })

  const convert = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some JSONL first.')
      return
    }
    const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const rows: Flattened[] = []
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line)
        rows.push(flatten(parsed))
      } catch {
        toast.error('Invalid JSON on a line — please check your input.')
        return
      }
    }
    if (rows.length === 0) {
      toast.error('No data found in the input.')
      return
    }
    setResult(toCSV(rows))
    setHasRun(true)
    toast.success(`Converted ${rows.length} row${rows.length === 1 ? '' : 's'}.`)
  }, [input])

  const clear = useCallback(() => {
    setInput('')
    setResult('')
    setHasRun(false)
    setFileName('')
  }, [])

  const download = useCallback(() => {
    if (!result) return
    const name = fileName ? fileName.replace(/\.jsonl?$/i, '') : 'jsonl'
    downloadBlob(result, safeFilename(`${name}.csv`), 'text/csv')
  }, [result, fileName])

  const downloadAll = useCallback(() => {
    if (!result) return
    downloadBlob(result, safeFilename('jsonl-to-csv.csv'), 'text/csv')
  }, [result])

  const summary = useMemo(() => {
    if (!hasRun || !result) return null
    const rows = result.split('\n').length - 1
    const cols = result.split('\n')[0].split(',').length
    return `${rows} rows × ${cols} columns`
  }, [hasRun, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <DropZone onFile={pickFile} accept=".jsonl,.json,application/json" label="Drop a .jsonl file here or click to browse" />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="jsonl-input">JSON Lines input</Label>
          {fileName && <span className="text-xs text-muted-foreground">{fileName}</span>}
        </div>
        <Textarea
          id="jsonl-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'{"name": "Ada", "age": 36}\n{"name": "Bob", "age": 41}'}
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={convert} className="min-h-11 flex-1 sm:flex-none">
          <FileJson className="mr-2 h-4 w-4" />
          Convert to CSV
        </Button>
        <Button variant="outline" onClick={clear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {hasRun && result && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">{summary}</span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy CSV
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            <DownloadAllButton onClick={downloadAll} />
          </div>
          <div className="max-h-80 overflow-auto rounded-md border">
            <textarea
              readOnly
              value={result}
              aria-label="CSV output"
              className="h-full min-h-44 w-full resize-y bg-background p-3 font-mono text-sm"
            />
          </div>
        </div>
      )}
    </div>
  )
}
