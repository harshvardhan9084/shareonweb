'use client'

// CSV Cleaner — fixes messy CSV data: stray quotes, mixed delimiters,
// and blank rows. All processing happens locally in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { delimiter: 'auto' }

function detectDelimiter(line: string): string {
  const candidates = [',', ';', '\t', '|']
  let best = ','
  let bestCount = 0
  for (const c of candidates) {
    const count = line.split(c).length - 1
    if (count > bestCount) {
      best = c
      bestCount = count
    }
  }
  return best
}

function cleanCell(cell: string, delimiter: string): string {
  let value = cell.trim()
  // Strip surrounding quotes if present
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    value = value.slice(1, -1)
  }
  // Remove any remaining stray quotes
  value = value.replace(/"/g, '')
  // Escape delimiter if present inside cell
  if (value.includes(delimiter)) {
    value = '"' + value.replace(/"/g, '""') + '"'
  }
  return value
}

export function CsvCleanerTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [filename, setFilename] = useState('cleaned.csv')
  const [settings, set] = useToolSettings('csv-cleaner', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some CSV data first.')
      return
    }

    const lines = input.split(/\r?\n/).filter((line) => line.trim() !== '')
    if (lines.length === 0) {
      toast.error('No data found to clean.')
      return
    }

    const delimiter = settings.delimiter === 'auto' ? detectDelimiter(lines[0]) : settings.delimiter
    const cleanedLines = lines.map((line) => {
      const cells = line.split(delimiter)
      return cells.map((cell) => cleanCell(cell, delimiter)).join(delimiter)
    })

    const output = cleanedLines.join('\n')
    setResult(output)
    toast.success('CSV cleaned successfully.')
  }, [input, settings.delimiter])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Clean the CSV first.')
      return
    }
    const blob = new Blob([result], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, filename.endsWith('.csv') ? filename : filename + '.csv')
  }, [result, filename])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your data never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="csv-input">Messy CSV</Label>
        <Textarea
          id="csv-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your CSV data here..."
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="delimiter-select">Delimiter</Label>
          <Select value={settings.delimiter} onValueChange={(v) => set({ delimiter: v })}>
            <SelectTrigger id="delimiter-select" className="min-h-11 w-full sm:w-44">
              <SelectValue placeholder="Auto-detect" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto-detect</SelectItem>
              <SelectItem value=",">Comma (,)</SelectItem>
              <SelectItem value=";">Semicolon (;)</SelectItem>
              <SelectItem value="\t">Tab</SelectItem>
              <SelectItem value="|">Pipe (|)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Clean CSV
        </Button>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="csv-output">Cleaned result</Label>
          </div>
          <Textarea
            id="csv-output"
            value={result}
            readOnly
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              aria-label="Output filename"
              className="min-h-11 w-full sm:w-48"
            />
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
