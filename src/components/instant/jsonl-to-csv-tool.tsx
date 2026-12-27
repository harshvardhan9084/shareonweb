'use client'

// JSONL to CSV — flattens JSON Lines into a CSV table client-side.
// Parses each line as JSON, collects all keys as columns, and renders
// the result as CSV text with copy/download actions.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { delimiter: ',' }

function flattenRow(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(out, flattenRow(value as Record<string, unknown>, fullKey))
    } else {
      out[fullKey] = value === null || value === undefined ? '' : String(value)
    }
  }
  return out
}

function jsonlToCsv(input: string, delimiter: string): { csv: string; error?: string } {
  const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (lines.length === 0) return { csv: '', error: 'No JSON lines found. Paste some JSONL or pick a file.' }

  const rows: Record<string, string>[] = []
  const allKeys = new Set<string>()
  for (const line of lines) {
    let parsed: unknown
    try {
      parsed = JSON.parse(line)
    } catch {
      return { csv: '', error: `Invalid JSON on line ${rows.length + 1}.` }
    }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { csv: '', error: `Line ${rows.length + 1} is not a JSON object.` }
    }
    const flat = flattenRow(parsed as Record<string, unknown>)
    Object.keys(flat).forEach((k) => allKeys.add(k))
    rows.push(flat)
  }

  const columns = Array.from(allKeys)
  const escape = (v: string) => {
    if (/["\n,]/.test(v)) return `"${v.replace(/"/g, '""')}"`
    return v
  }
  const header = columns.join(delimiter)
  const body = rows.map((r) => columns.map((c) => escape(r[c] ?? '')).join(delimiter))
  return { csv: [header, ...body].join('\n') }
}

export function JsonlToCsvTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [lastError, setLastError] = useState('')
  const [settings, set] = useToolSettings('jsonl-to-csv', DEFAULTS)

  const run = useCallback(() => {
    const { csv, error } = jsonlToCsv(input, settings.delimiter)
    if (error) {
      setLastError(error)
      toast.error(error)
      setOutput('')
      return
    }
    setLastError('')
    setOutput(csv)
    toast.success('Converted to CSV.')
  }, [input, settings.delimiter])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setInput(text)
      const { csv, error } = jsonlToCsv(text, settings.delimiter)
      if (error) {
        setLastError(error)
        toast.error(error)
        setOutput('')
      } else {
        setLastError('')
        setOutput(csv)
        toast.success('File loaded and converted.')
      }
    }
    reader.readAsText(file)
  }, [settings.delimiter])

  const { pick, input: fileInput } = useFilePick('.jsonl,.ndjson,.json,text/plain', false, false, onFiles)

  const blob = useMemo(() => {
    if (!output) return null
    return new Blob([output], { type: 'text/csv;charset=utf-8' })
  }, [output])

  const handleDownload = useCallback(() => {
    if (!blob) return
    downloadBlob(blob, 'converted.csv')
  }, [blob])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON Lines never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="jsonl-input">JSON Lines input</Label>
        <Textarea
          id="jsonl-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`{"name": "Ada", "age": 36}\n{"name": "Bob", "age": 41}`}
          className="min-h-11 font-mono text-sm"
          rows={8}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Convert</Button>
        <Button variant="outline" className="min-h-11" onClick={pick}>{fileInput}Pick .jsonl file</Button>
      </div>
      {lastError && (
        <p className="text-sm text-destructive" role="alert">{lastError}</p>
      )}
      {output && (
        <div className="space-y-2">
          <Label htmlFor="csv-output">CSV output</Label>
          <Textarea
            id="csv-output"
            value={output}
            readOnly
            className="min-h-11 font-mono text-sm"
            rows={8}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(output)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download CSV</Button>
          </div>
        </div>
      )}
      {blob && (
        <DownloadAllButton files={[{ name: 'converted.csv', blob }]} archiveName="jsonl-csv.zip" />
      )}
    </div>
  )
}
