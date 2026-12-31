'use client'

// CSV to SQL — Generates CREATE TABLE and INSERT statements from CSV data.
// Parses CSV client-side, infers column types from sample rows, and outputs SQL.
// Everything runs in this tab; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, copyWithFeedback, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  tableName: 'my_table',
  batchInsert: true,
  quoteStrings: true,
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
      } else if (ch === '\r') {
        // skip carriage return
      } else {
        field += ch
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

function inferType(values: string[]): string {
  let allInt = true
  let allFloat = true
  let allBool = true
  let allDate = true

  for (const v of values) {
    const t = v.trim()
    if (t === '') continue
    if (!/^-?\d+$/.test(t)) allInt = false
    if (!/^-?\d*\.?\d+$/.test(t)) allFloat = false
    if (t !== 'true' && t !== 'false' && t !== 'TRUE' && t !== 'FALSE' && t !== '1' && t !== '0') allBool = false
    if (isNaN(Date.parse(t))) allDate = false
  }

  if (allBool) return 'BOOLEAN'
  if (allInt) return 'INTEGER'
  if (allFloat) return 'REAL'
  if (allDate) return 'TIMESTAMP'
  return 'TEXT'
}

function escapeString(v: string): string {
  return v.replace(/'/g, "''")
}

function toIdentifier(name: string): string {
  return name.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '').replace(/^\d+/, '') || 'column'
}

function generateSQL(rows: string[][], tableName: string, batch: boolean, quote: boolean): string {
  if (rows.length < 2) return ''
  const headers = rows[0].map((h) => toIdentifier(h))
  const dataRows = rows.slice(1)
  const colCount = headers.length

  const sampleValues = headers.map((_, i) => dataRows.slice(0, 20).map((r) => r[i] ?? '').filter((v) => v.trim() !== ''))
  const colTypes = sampleValues.map((v) => inferType(v))

  const createLines = headers.map((h, i) => `  ${h} ${colTypes[i]}`)
  const createTable = `CREATE TABLE ${tableName} (\n${createLines.join(',\n')}\n);`

  const formatValue = (v: string, type: string) => {
    const t = v.trim()
    if (t === '') return 'NULL'
    if (type === 'INTEGER' || type === 'REAL') return t
    if (type === 'BOOLEAN') {
      return t === 'true' || t === 'TRUE' || t === '1' ? 'TRUE' : 'FALSE'
    }
    if (type === 'TIMESTAMP') return `'${escapeString(t)}'`
    return quote ? `'${escapeString(t)}'` : t
  }

  if (batch) {
    const values = dataRows.map((r) => {
      const cells = headers.map((_, i) => formatValue(r[i] ?? '', colTypes[i]))
      return `(${cells.join(', ')})`
    })
    return `${createTable}\n\nINSERT INTO ${tableName} (${headers.join(', ')}) VALUES\n${values.join(',\n')};`
  }

  const inserts = dataRows.map((r) => {
    const cells = headers.map((_, i) => formatValue(r[i] ?? '', colTypes[i]))
    return `INSERT INTO ${tableName} (${headers.join(', ')}) VALUES (${cells.join(', ')});`
  })
  return `${createTable}\n\n${inserts.join('\n')}`
}

export function CsvToSqlTool() {
  const [csvText, setCsvText] = useState('')
  const [fileInfo, setFileInfo] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('csv-to-sql', DEFAULTS)

  const run = useCallback(() => {
    const text = csvText.trim()
    if (!text) {
      toast.error('Paste CSV text or pick a file first.')
      return
    }
    const rows = parseCSV(text)
    if (rows.length < 2) {
      toast.error('CSV needs a header row and at least one data row.')
      return
    }
    const sql = generateSQL(rows, settings.tableName.trim() || 'my_table', settings.batchInsert, settings.quoteStrings)
    setResult(sql)
  }, [csvText, settings.tableName, settings.batchInsert, settings.quoteStrings])

  const handleFile = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setCsvText(text)
      setFileInfo(`${file.name} (${formatBytes(file.size)})`)
      const rows = parseCSV(text)
      if (rows.length >= 2) {
        const sql = generateSQL(rows, settings.tableName.trim() || 'my_table', settings.batchInsert, settings.quoteStrings)
        setResult(sql)
      }
    }
    reader.readAsText(file)
  }, [settings.tableName, settings.batchInsert, settings.quoteStrings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV data never leaves your device." />

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="csv-input">CSV data</Label>
          <TwoStepClear
            question="Clear all CSV data and results?"
            onErase={() => { setCsvText(''); setResult(''); setFileInfo('') }}
          />
        </div>
        <Textarea
          id="csv-input"
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="header1,header2,header3\nvalue1,value2,value3\n..."
          className="min-h-40 font-mono text-sm"
        />
        {fileInfo && <p className="text-xs text-muted-foreground">{fileInfo}</p>}
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => {
          const input = document.createElement('input')
          input.type = 'file'
          input.accept = '.csv,text/csv'
          input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0]
            if (file) handleFile([file])
          }
          input.click()
        }}>
          Pick CSV file
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="table-name">Table name</Label>
          <Input
            id="table-name"
            value={settings.tableName}
            onChange={(e) => set({ tableName: e.target.value })}
            className="min-h-11 font-mono"
            placeholder="my_table"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="insert-mode">Insert mode</Label>
          <Select value={settings.batchInsert ? 'batch' : 'single'} onValueChange={(v) => set({ batchInsert: v === 'batch' })}>
            <SelectTrigger id="insert-mode" className="min-h-11 w-full">
              <SelectValue placeholder="Insert mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="batch">Batch insert (one statement)</SelectItem>
              <SelectItem value="single">Individual inserts</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="quote-strings" className="text-sm font-medium">Quote string values</Label>
          <p className="text-xs text-muted-foreground">Wrap TEXT values in single quotes</p>
        </div>
        <Switch id="quote-strings" checked={settings.quoteStrings} onCheckedChange={(v) => set({ quoteStrings: v })} />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Generate SQL</Button>
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label>Generated SQL</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => downloadBlob(new Blob([result], { type: 'text/plain' }), `${settings.tableName}.sql`)}>Download</Button>
            </div>
          </div>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-xs font-mono">{result}</pre>
        </div>
      )}
    </div>
  )
}