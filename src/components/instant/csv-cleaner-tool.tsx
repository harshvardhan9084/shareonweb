'use client'

// CSV Cleaner — fixes messy CSV text by detecting its delimiter, stripping stray
// quotes, removing blank rows, and normalizing columns. All processing happens
// in this browser tab; nothing is sent to any server.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CsvCleanerTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('csv-cleaner', { removeBlankRows: true })

  const cleanCsv = useCallback((raw: string): string => {
    if (!raw.trim()) return ''

    // Detect most common delimiter from the first non-empty line
    const lines = raw.split(/\r?\n/)
    const firstLine = lines.find((l) => l.trim().length > 0) || ''
    const delimiters = [',', ';', '\t', '|']
    const delimiterCounts = delimiters
      .map((d) => ({ d, count: (firstLine.match(new RegExp(`\\${d}`, 'g')) || []).length }))
      .sort((a, b) => b.count - a.count)
    const delim = delimiterCounts[0].count > 0 ? delimiterCounts[0].d : ','

    const rows: string[][] = []
    let current: string[] = []
    let field = ''
    let inQuotes = false

    for (const line of lines) {
      if (line.trim() === '') {
        if (settings.removeBlankRows) continue
        if (current.length > 0 || field) {
          current.push(field)
          rows.push(current)
          current = []
          field = ''
        }
        continue
      }

      for (let i = 0; i < line.length; i++) {
        const ch = line[i]
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            field += '"'
            i++
          } else {
            inQuotes = !inQuotes
          }
        } else if (ch === delim && !inQuotes) {
          current.push(field)
          field = ''
        } else {
          field += ch
        }
      }

      if (inQuotes) {
        // Multi-line quoted field, continue on next line
        field += '\n'
      } else {
        current.push(field)
        field = ''
        rows.push(current)
        current = []
      }
    }

    if (current.length > 0 || field) {
      current.push(field)
      rows.push(current)
    }

    // Determine max column count
    const maxCols = rows.reduce((max, r) => Math.max(max, r.length), 0)
    if (maxCols === 0) return ''

    // Normalize rows and quote fields containing delimiter, quotes, or newlines
    const cleanRows = rows.map((r) => {
      while (r.length < maxCols) r.push('')
      return r
        .slice(0, maxCols)
        .map((f) => {
          const trimmed = f.trim()
          if (trimmed.includes(delim) || trimmed.includes('"') || trimmed.includes('\n')) {
            return `"${trimmed.replace(/"/g, '""')}"`
          }
          return trimmed
        })
        .join(delim)
    })

    return cleanRows.join('\n')
  }, [settings.removeBlankRows])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some CSV text first.')
      setResult('')
      return
    }
    const cleaned = cleanCsv(input)
    if (!cleaned) {
      toast.error('Could not find any CSV data in that input.')
      setResult('')
      return
    }
    setResult(cleaned)
    toast.success('CSV cleaned.')
  }, [input, cleanCsv])

  const clear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('cleaned.csv'))
  }, [result])

  const rowCount = useMemo(() => {
    if (!result) return 0
    return result.split('\n').filter((l) => l.trim().length > 0).length
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All cleaning happens in this tab. Your data never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="csv-input">Messy CSV</Label>
        <Textarea
          id="csv-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste messy CSV here…"
          className="min-h-[160px] font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Clean CSV</Button>
        <Button variant="outline" onClick={clear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="csv-output">Cleaned result ({rowCount} rows)</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
          </div>
          <Textarea
            id="csv-output"
            readOnly
            value={result}
            className="min-h-[160px] font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
