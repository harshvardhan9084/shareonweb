'use client'

// CSV to JSONL — converts CSV text into JSON Lines for ML pipelines.
// The parser handles quoted fields, embedded commas, and newlines inside quotes.
// All parsing happens in this tab with plain browser APIs — nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

function parseCsv(text: string): string[][] {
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
      } else if (ch !== '\r') {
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

export function CsvToJsonlTool() {
  const [csv, setCsv] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('csv-to-jsonl', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = csv.trim()
    if (!trimmed) {
      setResult('')
      toast.error('Paste some CSV first.')
      return
    }

    const rows = parseCsv(trimmed)
    if (rows.length < 2) {
      setResult('')
      toast.error('CSV needs a header row and at least one data row.')
      return
    }

    const headers = rows[0].map(h => h.trim())
    if (headers.some(h => !h)) {
      setResult('')
      toast.error('Header row contains an empty column name.')
      return
    }

    const lines: string[] = []
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i]
      const obj: Record<string, string> = {}
      for (let j = 0; j < headers.length; j++) {
        obj[headers[j]] = row[j] !== undefined ? row[j].trim() : ''
      }
      lines.push(JSON.stringify(obj))
    }

    if (lines.length === 0) {
      setResult('')
      toast.error('No data rows found.')
      return
    }

    const output = lines.join('\n') + '\n'
    setResult(output)
    toast.success(`Converted ${lines.length} rows.`)
  }, [csv])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'application/x-ndjson' })
    downloadBlob(blob, 'output.jsonl')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV input</Label>
        <Textarea
          id="csv-input"
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder={'name,age,city\nAlice,30,New York\nBob,25,"San Francisco, CA"'}
          rows={8}
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Convert</Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={() => { setCsv(''); setResult('') }}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label>JSONL output</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm">{result}</pre>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={download}>
              Download .jsonl
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}