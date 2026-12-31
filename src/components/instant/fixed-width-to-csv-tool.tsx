'use client'

// Fixed Width to CSV — parse fixed-width column text into a CSV file.
// Everything runs in the browser: no data is ever sent to a server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  widths: '',
  auto: true,
}

function parseWidths(raw: string): number[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const n = parseInt(s, 10)
      return isNaN(n) ? 0 : n
    })
    .filter((n) => n > 0)
}

function autoDetectWidths(line: string): number[] {
  const widths: number[] = []
  let i = 0
  while (i < line.length) {
    let j = i
    while (j < line.length && line[j] !== ' ') j++
    if (j > i) widths.push(j - i)
    i = j + 1
  }
  return widths
}

function splitFixed(line: string, widths: number[]): string[] {
  const out: string[] = []
  let pos = 0
  for (const w of widths) {
    out.push(line.slice(pos, pos + w).trim())
    pos += w
  }
  if (pos < line.length) out.push(line.slice(pos).trim())
  return out
}

function toCsv(rows: string[][]): string {
  const escape = (cell: string) =>
    /[,"\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
  return rows.map((r) => r.map(escape).join(',')).join('\n')
}

export function FixedWidthToCsvTool() {
  const [input, setInput] = useState('')
  const [csv, setCsv] = useState('')
  const [settings, set] = useToolSettings('fixed-width-to-csv', DEFAULTS)

  const run = useCallback(() => {
    const lines = input.split(/\r?\n/).filter((l) => l.trim())
    if (lines.length === 0) {
      toast.error('Paste some fixed-width text first.')
      return
    }

    let widths: number[]
    if (settings.auto) {
      const sample = lines[0]
      widths = autoDetectWidths(sample)
      if (widths.length === 0) {
        toast.error('Could not auto-detect columns. Enter widths manually.')
        return
      }
    } else {
      widths = parseWidths(settings.widths)
      if (widths.length === 0) {
        toast.error('Enter at least one column width.')
        return
      }
    }

    const rows = lines.map((l) => splitFixed(l, widths))
    const maxCols = Math.max(...rows.map((r) => r.length))
    const header = Array.from({ length: maxCols }, (_, i) => `column_${i + 1}`)
    const allRows = [header, ...rows]
    const result = toCsv(allRows)
    setCsv(result)
  }, [input, settings])

  const handleDownload = useCallback(() => {
    if (!csv) return
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'fixed-width.csv')
  }, [csv])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your input text and columns are processed only in this tab." />

      <div className="space-y-2">
        <Label htmlFor="fixed-input">Fixed-width text</Label>
        <Textarea
          id="fixed-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your fixed-width text here…"
          className="min-h-40"
        />
      </div>

      <div className="flex items-center gap-3">
        <input
          id="auto-detect"
          type="checkbox"
          checked={settings.auto}
          onChange={(e) => set({ auto: e.target.checked })}
          className="h-4 w-4"
        />
        <label htmlFor="auto-detect" className="text-sm">Auto-detect column widths</label>
      </div>

      {!settings.auto && (
        <div className="space-y-2">
          <Label htmlFor="widths">Column widths (comma-separated)</Label>
          <Input
            id="widths"
            value={settings.widths}
            onChange={(e) => set({ widths: e.target.value })}
            placeholder="10, 15, 8"
            className="min-h-11"
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Convert</Button>
        <Button variant="outline" onClick={handleDownload} disabled={!csv} className="min-h-11">
          Download CSV
        </Button>
      </div>

      {csv && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label>CSV preview</Label>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(csv)}
            >
              Copy
            </Button>
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs whitespace-pre-wrap">{csv}</pre>
        </div>
      )}
    </div>
  )
}
