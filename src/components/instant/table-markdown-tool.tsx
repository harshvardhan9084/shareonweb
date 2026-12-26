'use client'

// Markdown Table Maker — converts CSV or row-based text into aligned markdown tables.
// All parsing and formatting happens locally in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Table2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DELIMITERS = [
  { value: 'auto', label: 'Auto-detect' },
  { value: ',', label: 'Comma (,)' },
  { value: '\t', label: 'Tab' },
  { value: ';', label: 'Semicolon (;)' },
  { value: '|', label: 'Pipe (|)' }
]

export function TableMarkdownTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('table-markdown', {
    delimiter: 'auto',
    hasHeader: true
  })

  const detectDelimiter = useCallback((text: string): string => {
    const firstLine = text.split(/\r?\n/)[0] || ''
    const candidates = [',', '\t', ';', '|']
    let best = ','
    let bestCount = -1
    for (const c of candidates) {
      const count = firstLine.split(c).length - 1
      if (count > bestCount) {
        bestCount = count
        best = c
      }
    }
    return best
  }, [])

  const buildTable = useCallback((): string => {
    if (!input.trim()) {
      toast.error('Paste some data first.')
      return ''
    }

    const delim = settings.delimiter === 'auto' ? detectDelimiter(input) : settings.delimiter
    const rows = input
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => line.split(delim).map((cell) => cell.trim()))

    if (rows.length === 0) {
      toast.error('No valid rows found.')
      return ''
    }

    const maxCols = Math.max(...rows.map((r) => r.length))
    if (maxCols === 0) {
      toast.error('No columns found in input.')
      return ''
    }

    const normalizedRows = rows.map((r) => {
      const cells = [...r]
      while (cells.length < maxCols) cells.push('')
      return cells
    })

    const widths = Array(maxCols).fill(0)
    for (const row of normalizedRows) {
      row.forEach((cell, i) => {
        widths[i] = Math.max(widths[i], cell.length)
      })
    }

    const formatRow = (row: string[]) =>
      '| ' + row.map((cell, i) => cell.padEnd(widths[i])).join(' | ') + ' |'

    const header = normalizedRows[0]
    const bodyRows = settings.hasHeader ? normalizedRows.slice(1) : normalizedRows
    const lines: string[] = [formatRow(header)]

    if (settings.hasHeader) {
      lines.push('| ' + widths.map((w) => '-'.repeat(w)).join(' | ') + ' |')
    }

    for (const row of bodyRows) {
      lines.push(formatRow(row))
    }

    return lines.join('\n')
  }, [input, settings, detectDelimiter])

  const run = useCallback(() => {
    const out = buildTable()
    setResult(out)
    if (out) {
      navigator.clipboard?.writeText(out).catch(() => {})
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [buildTable])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    downloadBlob(result, safeFilename('markdown-table.md'), 'text/markdown')
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
    setCopied(false)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your data is never sent anywhere." />

      <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-3">
        <Table2 className="h-4 w-4 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Paste CSV or rows — I&apos;ll align it into a markdown table.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="src">Input data</Label>
        <Textarea
          id="src"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'name,age,city\nAlice,30,NYC\nBob,25,LA'}
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="delimiter">Delimiter</Label>
          <Select
            id="delimiter"
            value={settings.delimiter}
            onValueChange={(v) => setSettings({ delimiter: v })}
          >
            {DELIMITERS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex items-center gap-2 pb-1">
            <Switch
              id="hasHeader"
              checked={settings.hasHeader}
              onCheckedChange={(v) => setSettings({ hasHeader: v })}
            />
            <Label htmlFor="hasHeader">First row is header</Label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Generate table
        </Button>
        {input && (
          <Button variant="outline" onClick={handleClear} className="min-h-11">
            Clear
          </Button>
        )}
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm">
            {result}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download .md
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
