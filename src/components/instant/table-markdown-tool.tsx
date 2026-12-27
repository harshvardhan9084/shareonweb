'use client'

// Markdown Table Maker — converts CSV or delimited rows into an aligned
// Markdown table. All parsing and formatting happens on-device using plain
// browser APIs; nothing is ever sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { delimiter: 'auto', header: true }

function detectDelimiter(text: string): string {
  const sample = text.slice(0, 2000)
  const candidates = [',', '\t', ';', '|']
  let best = ','
  let bestCount = 0
  for (const c of candidates) {
    const count = sample.split(c).length - 1
    if (count > bestCount) {
      best = c
      bestCount = count
    }
  }
  return best
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, '<br>')
}

function buildTable(text: string, delimiter: string, header: boolean): string {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length === 0) return ''
  const sep = delimiter === 'auto' ? detectDelimiter(text) : delimiter
  const rows = lines.map((line) => line.split(sep).map((cell) => cell.trim()))
  const cols = Math.max(...rows.map((r) => r.length))
  const padded = rows.map((r) => {
    while (r.length < cols) r.push('')
    return r
  })
  const widths = Array.from({ length: cols }, (_, ci) =>
    Math.max(...padded.map((r) => escapeCell(r[ci]).length))
  )
  const formatRow = (cells: string[]) =>
    '| ' + cells.map((c, ci) => escapeCell(c).padEnd(widths[ci])).join(' | ') + ' |'
  const out: string[] = []
  const start = header ? 0 : 1
  out.push(formatRow(padded[start]))
  out.push('| ' + widths.map((w) => '-'.repeat(Math.max(w, 3))).join(' | ') + ' |')
  for (let i = start + 1; i < padded.length; i++) {
    out.push(formatRow(padded[i]))
  }
  return out.join('\n')
}

export function TableMarkdownTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('table-markdown', DEFAULTS)

  const result = useMemo(() => buildTable(text, settings.delimiter, settings.header), [text, settings.delimiter, settings.header])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy — paste some data first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — paste some data first.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/markdown' }), 'table.md')
  }, [result])

  const handleClear = useCallback(() => {
    setText('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your data never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">Paste CSV or rows</Label>
        <Textarea
          id="csv-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"name,age,city\nAlice,30,New York\nBob,25,London"}
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="delimiter-select">Delimiter</Label>
          <Select value={settings.delimiter} onValueChange={(v) => set({ delimiter: v })}>
            <SelectTrigger id="delimiter-select" className="min-h-11 w-40">
              <span>{settings.delimiter === 'auto' ? 'Auto-detect' : `'${settings.delimiter}'`}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto-detect</SelectItem>
              <SelectItem value=",">Comma (,)</SelectItem>
              <SelectItem value="\t">Tab</SelectItem>
              <SelectItem value=";">Semicolon (;)</SelectItem>
              <SelectItem value="|">Pipe (|)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 pb-1">
          <input
            id="header-toggle"
            type="checkbox"
            checked={settings.header}
            onChange={(e) => set({ header: e.target.checked })}
            className="h-5 w-5 rounded border-border accent-foreground"
          />
          <Label htmlFor="header-toggle" className="text-sm font-normal">First row is header</Label>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11" disabled={!result}>Copy</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11" disabled={!result}>Download .md</Button>
        <TwoStepClear
          question="Clear all input?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <pre className="overflow-x-auto rounded-md border border-border bg-background p-4 text-sm leading-relaxed">{result}</pre>
        </div>
      )}
    </div>
  )
}