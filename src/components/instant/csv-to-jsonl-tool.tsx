'use client'

// CSV to JSONL — converts CSV rows into JSON Lines (JSONL) for ML pipelines.
// Parses CSV with a simple state machine, respects quotes, and outputs one JSON
// object per line. Runs fully on-device with no network calls.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Delimiter = ',' | '\t' | ';' | '|'

function parseCSV(text: string, delim: Delimiter): string[][] {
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
      } else if (ch === delim) {
        row.push(field)
        field = ''
      } else if (ch === '\n') {
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      } else if (ch === '\r') {
        // skip carriage returns
      } else {
        field += ch
      }
    }
  }

  // flush last row
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

export function CsvToJsonlTool() {
  const [input, setInput] = useState('')
  const [delimiter, setDelimiter] = useState<Delimiter>(',')
  const [hasHeader, setHasHeader] = useState(true)
  const [emptyAsNull, setEmptyAsNull] = useState(true)

  const [settings, setSettings] = useToolSettings('csv-to-jsonl', {
    delimiter: ',' as Delimiter,
    hasHeader: true,
    emptyAsNull: true,
  })

  const applySettings = useCallback(() => {
    setDelimiter(settings.delimiter)
    setHasHeader(settings.hasHeader)
    setEmptyAsNull(settings.emptyAsNull)
  }, [settings])

  const result = useMemo(() => {
    if (!input.trim()) return ''

    const rows = parseCSV(input, delimiter)
    if (rows.length === 0) return ''

    const headers = hasHeader ? rows[0] : rows[0].map((_, i) => `field${i + 1}`)
    const dataRows = hasHeader ? rows.slice(1) : rows

    if (dataRows.length === 0) return ''

    return dataRows
      .map((row) => {
        const obj: Record<string, string | null> = {}
        headers.forEach((header, i) => {
          const val = row[i]?.trim() ?? ''
          obj[header] = emptyAsNull && val === '' ? null : val
        })
        return JSON.stringify(obj)
      })
      .join('\n')
  }, [input, delimiter, hasHeader, emptyAsNull])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet. Add some CSV first.')
      return
    }
    const blob = new Blob([result], { type: 'application/x-ndjson' })
    downloadBlob(blob, safeFilename('data.jsonl'))
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV is never sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV input</Label>
        <Textarea
          id="csv-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="name,age,city\nAlice,30,NYC\nBob,25,"
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="delimiter-select">Delimiter</Label>
          <Select
            value={delimiter}
            onValueChange={(v) => setDelimiter(v as Delimiter)}
          >
            <SelectTrigger id="delimiter-select" className="min-h-11">
              <SelectValue placeholder="Select delimiter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value=",">Comma (,)</SelectItem>
              <SelectItem value="\t">Tab</SelectItem>
              <SelectItem value=";">Semicolon (;)</SelectItem>
              <SelectItem value="|">Pipe (|)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end space-x-2">
          <div className="flex items-center space-x-2 pb-1">
            <Switch
              id="has-header"
              checked={hasHeader}
              onCheckedChange={setHasHeader}
            />
            <Label htmlFor="has-header" className="cursor-pointer">First row is header</Label>
          </div>
        </div>

        <div className="flex items-end space-x-2">
          <div className="flex items-center space-x-2 pb-1">
            <Switch
              id="empty-null"
              checked={emptyAsNull}
              onCheckedChange={setEmptyAsNull}
            />
            <Label htmlFor="empty-null" className="cursor-pointer">Empty fields become null</Label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={applySettings}
          variant="outline"
          className="min-h-11"
        >
          Apply saved settings
        </Button>
        <TwoStepClear
          onClear={() => {
            setInput('')
          }}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="jsonl-output">JSONL output</Label>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
              disabled={!result}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleDownload}
              disabled={!result}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
        <Textarea
          id="jsonl-output"
          readOnly
          value={result}
          placeholder="JSONL output appears here…"
          className="min-h-44 font-mono text-sm"
        />
      </div>
    </div>
  )
}
