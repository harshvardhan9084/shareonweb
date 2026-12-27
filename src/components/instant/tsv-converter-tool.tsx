'use client'

// TSV Converter — converts between TSV, CSV, and JSON while preserving tabs
// inside quoted values. Parsing and serialization happen in this tab with
// plain browser APIs, so the data never leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { target: 'csv' }

function parseDelimited(text: string, delimiter: string): string[][] {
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
      } else if (ch === delimiter) {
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
  row.push(field)
  if (row.length > 1 || row[0] !== '') rows.push(row)
  return rows
}

function parseJSON(text: string): string[][] {
  const data = JSON.parse(text)
  if (!Array.isArray(data) || data.length === 0) throw new Error('JSON must be a non-empty array')
  const rows: string[][] = []
  if (Array.isArray(data[0])) {
    for (const item of data) {
      if (!Array.isArray(item)) throw new Error('JSON array must contain arrays')
      rows.push(item.map((v: unknown) => String(v)))
    }
  } else if (typeof data[0] === 'object' && data[0] !== null) {
    const keys = Object.keys(data[0])
    rows.push(keys)
    for (const item of data) {
      rows.push(keys.map((k) => String((item as Record<string, unknown>)[k] ?? '')))
    }
  } else {
    throw new Error('JSON must be an array of arrays or objects')
  }
  return rows
}

function serializeDelimited(rows: string[][], delimiter: string): string {
  return rows
    .map((row) =>
      row
        .map((field) => {
          if (field.includes(delimiter) || field.includes('"') || field.includes('\n')) {
            return '"' + field.replace(/"/g, '""') + '"'
          }
          return field
        })
        .join(delimiter),
    )
    .join('\n')
}

function serializeJSON(rows: string[][]): string {
  const headers = rows[0]
  const data = rows.slice(1).map((row) => {
    const obj: Record<string, string> = {}
    headers.forEach((h, i) => {
      obj[h] = row[i] ?? ''
    })
    return obj
  })
  return JSON.stringify(data, null, 2)
}

export function TsvConverterTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('tsv-converter', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some data first.')
      return
    }
    try {
      let rows: string[][]
      if (settings.target === 'csv') {
        rows = parseDelimited(trimmed, '\t')
        setOutput(serializeDelimited(rows, ','))
      } else if (settings.target === 'json') {
        rows = parseDelimited(trimmed, '\t')
        setOutput(serializeJSON(rows))
      } else if (settings.target === 'tsv-csv') {
        rows = parseDelimited(trimmed, ',')
        setOutput(serializeDelimited(rows, '\t'))
      } else {
        rows = parseJSON(trimmed)
        setOutput(serializeDelimited(rows, '\t'))
      }
    } catch {
      toast.error('Could not parse input. Check the format.')
    }
  }, [input, settings.target])

  const download = useCallback(() => {
    if (!output) {
      toast.error('Convert something first.')
      return
    }
    const ext = settings.target === 'json' ? 'json' : 'csv'
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), `converted.${ext}`)
  }, [output, settings.target])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your data never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="input">Input data</Label>
        <Textarea
          id="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste TSV, CSV, or JSON here…"
          rows={8}
          className="min-h-11 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="target-select">Convert to</Label>
          <Select value={settings.target} onValueChange={(v) => set({ target: v })}>
            <SelectTrigger id="target-select" className="w-full min-h-11 sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="csv">CSV</SelectItem>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="tsv-csv">TSV (from CSV)</SelectItem>
              <SelectItem value="tsv-json">TSV (from JSON)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Convert</Button>
      </div>
      {output && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="output">Result</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(output)}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                Download
              </Button>
            </div>
          </div>
          <Textarea id="output" value={output} readOnly rows={8} className="min-h-11 font-mono text-sm" />
        </div>
      )}
      <TwoStepClear
        question="Clear input and output?"
        onErase={() => { setInput(''); setOutput('') }}
      />
    </div>
  )
}
