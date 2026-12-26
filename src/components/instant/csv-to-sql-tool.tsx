'use client'

// CSV to SQL — converts CSV text (with header row) into CREATE TABLE + INSERT
// statements. All parsing and type guessing happen locally in the browser.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CsvToSqlTool() {
  const [csv, setCsv] = useState('')
  const [tableName, setTableName] = useState('my_table')
  const [sql, setSql] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('csv-to-sql', { quoteStrings: true })

  const parseCSV = useCallback((text: string): string[][] => {
    const rows: string[][] = []
    let row: string[] = []
    let field = ''
    let inQuotes = false
    for (let i = 0; i < text.length; i++) {
      const c = text[i]
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            field += '"'
            i++
          } else {
            inQuotes = false
          }
        } else {
          field += c
        }
      } else {
        if (c === '"') {
          inQuotes = true
        } else if (c === ',') {
          row.push(field)
          field = ''
        } else if (c === '\n' || c === '\r') {
          if (c === '\r' && text[i + 1] === '\n') i++
          row.push(field)
          field = ''
          if (row.some((f) => f.trim() !== '')) {
            rows.push(row)
          }
          row = []
        } else {
          field += c
        }
      }
    }
    row.push(field)
    if (row.some((f) => f.trim() !== '')) rows.push(row)
    return rows
  }, [])

  const guessType = useCallback((values: string[]): string => {
    const nonEmpty = values.filter((v) => v.trim() !== '')
    if (nonEmpty.length === 0) return 'TEXT'
    if (nonEmpty.every((v) => /^-?\d+$/.test(v.trim()))) return 'INTEGER'
    if (nonEmpty.every((v) => /^-?\d*\.\d+$/.test(v.trim()))) return 'REAL'
    return 'TEXT'
  }, [])

  const sanitizeIdentifier = useCallback((name: string): string => {
    const cleaned = name.replace(/[^a-zA-Z0-9_]/g, '_')
    return cleaned || 'my_table'
  }, [])

  const generate = useCallback(() => {
    const trimmed = csv.trim()
    if (!trimmed) {
      toast.error('Paste some CSV data first.')
      return
    }
    const rows = parseCSV(trimmed)
    if (rows.length < 2) {
      toast.error('CSV needs a header row and at least one data row.')
      return
    }
    const headers = rows[0].map((h) => h.trim() || 'column')
    const dataRows = rows.slice(1)
    const table = sanitizeIdentifier(tableName.trim())
    const cols = headers.map((h, i) => {
      const base = sanitizeIdentifier(h)
      const used = new Set<string>()
      let unique = base
      let n = 2
      while (used.has(unique)) {
        unique = `${base}_${n}`
        n++
      }
      used.add(unique)
      return unique
    })
    const types = cols.map((_, i) => guessType(dataRows.map((r) => r[i] ?? '')))
    const colDefs = cols.map((c, i) => `  ${c} ${types[i]}`).join(',\n')
    const createSql = `CREATE TABLE ${table} (\n${colDefs}\n);`
    const insertLines = dataRows.map((r) => {
      const vals = cols.map((_, i) => {
        const v = (r[i] ?? '').trim()
        if (v === '') return 'NULL'
        if (types[i] !== 'TEXT') return v
        const escaped = v.replace(/'/g, "''")
        return `'${escaped}'`
      })
      return `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${vals.join(', ')});`
    })
    const out = [createSql, '', ...insertLines].join('\n')
    setSql(out)
    setCopied(false)
    toast.success(`Generated ${insertLines.length} INSERT statement${insertLines.length === 1 ? '' : 's'}.`)
  }, [csv, parseCSV, sanitizeIdentifier, tableName, guessType])

  const handleCopy = useCallback(async () => {
    const ok = await copyWithFeedback(sql)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [sql])

  const handleDownload = useCallback(() => {
    if (!sql) return
    const filename = safeFilename(`${tableName || 'table'}.sql`)
    downloadBlob(new Blob([sql], { type: 'text/plain' }), filename)
  }, [sql, tableName])

  const clearAll = useCallback(() => {
    setCsv('')
    setTableName('my_table')
    setSql('')
    setCopied(false)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your data never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV data (with header row)</Label>
        <Textarea
          id="csv-input"
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder={'name,age,city\nAlice,30,New York\nBob,25,Los Angeles'}
          className="min-h-44 min-h-11 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2 flex-1">
          <Label htmlFor="table-name">Table name</Label>
          <Input
            id="table-name"
            value={tableName}
            onChange={(e) => setTableName(e.target.value)}
            placeholder="my_table"
            className="min-h-11 font-mono"
          />
        </div>
        <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
          Generate SQL
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11 w-full sm:w-auto">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {sql && (
        <div className="space-y-2">
          <Label htmlFor="sql-output">Generated SQL</Label>
          <div className="relative">
            <Textarea
              id="sql-output"
              value={sql}
              readOnly
              className="min-h-44 min-h-11 font-mono text-sm"
            />
            <div className="absolute right-2 top-2 flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="mr-1 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
