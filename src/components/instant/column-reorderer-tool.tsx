'use client'

// Column Reorderer — visually reorder, rename, or drop CSV columns.
// Parsing and all transformations happen in this tab using browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { delimiter: ',' }

function parseCSV(text: string, delimiter: string): string[][] {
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
      else if (ch === delimiter) { row.push(field); field = '' }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++
        row.push(field)
        rows.push(row)
        row = []; field = ''
      } else field += ch
    }
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(c => c.trim() !== ''))
}

function toCSV(rows: string[][], delimiter: string): string {
  return rows.map(row => row.map(field => {
    if (/["\n\r]|' + delimiter + '/.test(field)) {
      return '"' + field.replace(/"/g, '""') + '"'
    }
    return field
  }).join(delimiter)).join('\n')
}

export function ColumnReordererTool() {
  const [input, setInput] = useState('')
  const [order, setOrder] = useState<number[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [data, setData] = useState<string[][]>([])
  const [settings, set] = useToolSettings('column-reorderer', DEFAULTS)

  const applyInput = useCallback((text: string) => {
    if (!text.trim()) {
      toast.error('Paste or upload some CSV first.')
      return
    }
    const rows = parseCSV(text, settings.delimiter)
    if (rows.length === 0) {
      toast.error('No valid rows found in that CSV.')
      return
    }
    const colCount = Math.max(...rows.map(r => r.length))
    const h = Array.from({ length: colCount }, (_, i) => rows[0][i] ?? `Column ${i + 1}`)
    const body = rows.slice(1).map(r => {
      const row = [...r]
      while (row.length < colCount) row.push('')
      return row
    })
    setHeaders(h)
    setOrder(h.map((_, i) => i))
    setData(body)
    toast.success('CSV loaded — drag columns to reorder.')
  }, [settings.delimiter])

  const move = useCallback((from: number, to: number) => {
    setOrder(prev => {
      const next = [...prev]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })
  }, [])

  const renameColumn = useCallback((index: number, name: string) => {
    const real = order[index]
    setHeaders(prev => prev.map((h, i) => i === real ? name : h))
  }, [order])

  const dropColumn = useCallback((index: number) => {
    const real = order[index]
    setOrder(prev => prev.filter((_, i) => i !== index))
    setHeaders(prev => prev.map((h, i) => i === real ? '' : h))
    setData(prev => prev.map(row => row.map((cell, i) => i === real ? '' : cell)))
  }, [order])

  const resultRows = useMemo(() => {
    const active = order.filter(i => headers[i] !== '')
    const h = active.map(i => headers[i])
    const body = data.map(row => active.map(i => row[i]))
    return [h, ...body]
  }, [order, headers, data])

  const resultText = useMemo(() => toCSV(resultRows, settings.delimiter), [resultRows, settings.delimiter])

  const handleDownload = useCallback(() => {
    const blob = new Blob([resultText], { type: 'text/csv' })
    downloadBlob(blob, 'reordered.csv')
  }, [resultText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your CSV is parsed and transformed right here in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">Paste CSV</Label>
        <textarea
          id="csv-input"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
          placeholder="name,age,city\nAlice,30,NYC\nBob,25,LA"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => applyInput(input)} className="min-h-11">Load CSV</Button>
          <TwoStepClear
            question="Clear all loaded CSV data?"
            onErase={() => { setInput(''); setHeaders([]); setOrder([]); setData([]) }}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Delimiter</Label>
        <select
          className="min-h-11 rounded-md border bg-background px-3 text-sm"
          value={settings.delimiter}
          onChange={(e) => set({ delimiter: e.target.value })}
        >
          <option value=",">Comma</option>
          <option value="\t">Tab</option>
          <option value=";">Semicolon</option>
        </select>
      </div>
      {order.length > 0 && (
        <div className="space-y-2">
          <Label>Columns</Label>
          <div className="rounded-md border p-3">
            {order.map((_, index) => {
              const real = order[index]
              const name = headers[real]
              if (name === '') return null
              return (
                <div key={real} className="flex items-center gap-2 py-1">
                  <button
                    type="button"
                    className="min-h-11 min-w-11 cursor-grab rounded-md border px-2 text-muted-foreground"
                    aria-label="Drag to reorder"
                    onPointerDown={(e) => {
                      const startY = e.clientY
                      let startIndex = index
                      const onMove = (ev: PointerEvent) => {
                        const delta = ev.clientY - startY
                        const target = Math.round(startIndex + delta / 44)
                        if (target >= 0 && target < order.length && target !== startIndex) {
                          move(startIndex, target)
                          startIndex = target
                        }
                      }
                      const onUp = () => {
                        window.removeEventListener('pointermove', onMove)
                        window.removeEventListener('pointerup', onUp)
                      }
                      window.addEventListener('pointermove', onMove)
                      window.addEventListener('pointerup', onUp)
                    }}
                  >
                    ⠿
                  </button>
                  <Input
                    className="min-h-11 flex-1"
                    value={name}
                    onChange={(e) => renameColumn(index, e.target.value)}
                    aria-label={`Column ${index + 1} name`}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 min-w-11"
                    onClick={() => dropColumn(index)}
                    aria-label={`Drop column ${name}`}
                  >
                    ✕
                  </Button>
                </div>
              )
            })}
          </div>
        </div>
      )}
      {resultText && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="max-h-64 overflow-auto rounded-md border bg-background p-3">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  {resultRows[0].map((h, i) => (
                    <th key={i} className="border-b px-2 py-1 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resultRows.slice(1).slice(0, 5).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="border-b px-2 py-1">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(resultText)}>Copy CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download CSV</Button>
          </div>
        </div>
      )}
    </div>
  )
}