'use client'

// SQL to CSV Builder — run SELECT queries on pasted CSV/JSON data in-browser
// and download the result table as CSV. Uses a lightweight SQL engine that
// never sends data off-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const DEFAULTS = { limit: '100' }

// Minimal in-memory SQL engine for SELECT statements on array-of-objects data.
function runSelect(sql: string, rows: Record<string, string>[]): { columns: string[]; rows: string[][] } {
  const match = sql.match(/SELECT\s+(.+?)\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+(.+?))?(?:\s+LIMIT\s+(\d+))?\s*;?$/i)
  if (!match) throw new Error('Expected: SELECT columns FROM table [WHERE ...] [ORDER BY ...] [LIMIT n]')

  const selectPart = match[1].trim()
  const tableName = match[2]
  const whereClause = match[3]?.trim()
  const orderByClause = match[4]?.trim()
  const limit = match[5] ? parseInt(match[5], 10) : Infinity

  const columns = Object.keys(rows[0] || {})
  if (tableName.toLowerCase() !== 'data') throw new Error(`Unknown table "${tableName}". Use "data" as the table name.`)

  let filtered = rows
  if (whereClause) {
    filtered = rows.filter((row) => {
      const m = whereClause.match(/(\w+)\s*(=|!=|<>|>|>=|<|<=)\s*'([^']*)'/i)
      if (!m) throw new Error('WHERE only supports: column = \'value\', column != \'value\', column > number, etc.')
      const [, col, op, val] = m
      if (!(col in row)) throw new Error(`Unknown column "${col}" in WHERE clause.`)
      const a = row[col]
      const b = isNaN(Number(val)) ? val : Number(val)
      const an = isNaN(Number(a)) ? a : Number(a)
      switch (op) {
        case '=': return an == b
        case '!=': case '<>': return an != b
        case '>': return an > b
        case '>=': return an >= b
        case '<': return an < b
        case '<=': return an <= b
        default: return false
      }
    })
  }

  if (orderByClause) {
    const [col, dir] = orderByClause.split(/\s+/)
    if (!columns.includes(col)) throw new Error(`Unknown column "${col}" in ORDER BY.`)
    const mult = dir?.toUpperCase() === 'DESC' ? -1 : 1
    filtered = [...filtered].sort((x, y) => {
      const a = isNaN(Number(x[col])) ? x[col] : Number(x[col])
      const b = isNaN(Number(y[col])) ? y[col] : Number(y[col])
      return a > b ? mult : a < b ? -mult : 0
    })
  }

  const sliced = filtered.slice(0, limit)

  let outCols: string[]
  if (selectPart === '*') {
    outCols = columns
  } else {
    outCols = selectPart.split(',').map((s) => s.trim())
    for (const c of outCols) {
      if (!columns.includes(c)) throw new Error(`Unknown column "${c}" in SELECT.`)
    }
  }

  const outRows = sliced.map((row) => outCols.map((c) => row[c] ?? ''))
  return { columns: outCols, rows: outRows }
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) throw new Error('CSV needs a header row and at least one data row.')
  const headers = lines[0].split(',').map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim())
    const obj: Record<string, string> = {}
    headers.forEach((h, i) => { obj[h] = vals[i] ?? '' })
    return obj
  })
}

function parseJSON(text: string): Record<string, string>[] {
  const data = JSON.parse(text)
  if (!Array.isArray(data)) throw new Error('JSON must be an array of objects.')
  return data.map((item) => {
    if (typeof item !== 'object' || item === null) throw new Error('JSON items must be objects.')
    const obj: Record<string, string> = {}
    for (const [k, v] of Object.entries(item)) obj[k] = String(v)
    return obj
  })
}

export function SqlToCsvQueryBuilderTool() {
  const [dataset, setDataset] = useState('')
  const [sql, setSql] = useState('SELECT * FROM data LIMIT 100')
  const [format, setFormat] = useState('csv')
  const [result, setResult] = useState<{ columns: string[]; rows: string[][] } | null>(null)
  const [error, setError] = useState('')
  const [tableName, setTableName] = useState('data')

  const [settings, set] = useToolSettings('sql-to-csv-query-builder', DEFAULTS)

  const parsedData = useMemo(() => {
    if (!dataset.trim()) return null
    try {
      return format === 'csv' ? parseCSV(dataset) : parseJSON(dataset)
    } catch {
      return null
    }
  }, [dataset, format])

  const columns = useMemo(() => parsedData ? Object.keys(parsedData[0] || {}) : [], [parsedData])

  const runQuery = useCallback(() => {
    setError('')
    if (!dataset.trim()) {
      setError('Paste a CSV or JSON dataset first.')
      toast.error('Missing dataset')
      return
    }
    if (!sql.trim()) {
      setError('Write a SELECT query.')
      toast.error('Missing query')
      return
    }
    let rows: Record<string, string>[]
    try {
      rows = format === 'csv' ? parseCSV(dataset) : parseJSON(dataset)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Invalid data format.'
      setError(msg)
      toast.error('Invalid dataset')
      return
    }
    try {
      const r = runSelect(sql, rows)
      setResult(r)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Query failed.'
      setError(msg)
      setResult(null)
    }
  }, [dataset, sql, format])

  const downloadResult = useCallback(() => {
    if (!result) return
    const header = result.columns.join(',')
    const lines = result.rows.map((row) => row.join(','))
    const csv = [header, ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, 'query-result.csv')
  }, [result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Queries run in this tab via a lightweight in-memory SQL engine. Your data never leaves this device." />

      <div className="grid gap-4 md:grid-cols-[280px_1fr]">
        {/* Schema explorer */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Schema</CardTitle>
          </CardHeader>
          <CardContent>
            {parsedData ? (
              <div className="space-y-3">
                <div className="text-xs font-medium text-muted-foreground">Table: {tableName} ({parsedData.length} rows)</div>
                <div className="flex flex-wrap gap-1.5">
                  {columns.map((col) => (
                    <Badge key={col} variant="secondary" className="font-mono text-xs">{col}</Badge>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Paste data to see detected columns.</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="dataset">Dataset</Label>
            <Textarea
              id="dataset"
              placeholder="name,age,city\nAlice,30,NYC\nBob,25,LA"
              value={dataset}
              onChange={(e) => setDataset(e.target.value)}
              className="min-h-32 font-mono text-sm"
            />
            <div className="flex items-center gap-2">
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger id="format-select" className="w-32 min-h-11">
                  <SelectValue placeholder="Format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground">Use table name "data" in your query.</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sql">SQL Query</Label>
            <Textarea
              id="sql"
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              className="min-h-24 font-mono text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={runQuery} className="min-h-11">Run Query</Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(sql)}>Copy SQL</Button>
            {result && (
              <Button variant="outline" className="min-h-11" onClick={downloadResult}>
                Download CSV
              </Button>
            )}
          </div>

          {error && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {result && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Result ({result.rows.length} rows)</CardTitle>
              </CardHeader>
              <CardContent className="max-h-80 overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {result.columns.map((col) => (
                        <TableHead key={col}>{col}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.rows.map((row, i) => (
                      <TableRow key={i}>
                        {row.map((cell, j) => (
                          <TableCell key={j}>{cell}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
