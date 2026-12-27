'use client'

// Markdown Table to CSV — parses pipe-delimited Markdown tables and converts
// them to CSV format. Runs entirely in the browser; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  includeHeader: true,
}

export function MarkdownToCsvTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('markdown-to-csv', DEFAULTS)

  const parseTable = useCallback((text: string): string => {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0)
    if (lines.length === 0) return ''

    const rows: string[][] = []
    let inTable = false

    for (const line of lines) {
      if (!line.startsWith('|') && !line.includes('|')) {
        if (inTable) break
        continue
      }

      const cells = line
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim())

      // Skip alignment row (e.g. | --- | :---: |)
      if (cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c))) {
        continue
      }

      inTable = true
      rows.push(cells)
    }

    if (rows.length === 0) return ''

    const escapeCsv = (value: string): string => {
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value
    }

    return rows.map((row) => row.map(escapeCsv).join(',')).join('\n')
  }, [])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste a Markdown table first.')
      return
    }

    const csv = parseTable(input)
    if (!csv) {
      toast.error('No Markdown table found in the input.')
      setResult('')
      return
    }

    setResult(csv)
    toast.success('Table converted to CSV.')
  }, [input, parseTable])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/csv;charset=utf-8' })
    const filename = safeFilename('table.csv')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.click()
    URL.revokeObjectURL(link.href)
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your data never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="md-input">Markdown table</Label>
        <Textarea
          id="md-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="| Name | Age |\n| ---- | --- |\n| Alice | 30 |\n| Bob   | 25 |"
          className="min-h-32 font-mono"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Convert
        </Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={handleClear}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="csv-output">CSV output</Label>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                Download
              </Button>
            </div>
          </div>
          <Textarea
            id="csv-output"
            value={result}
            readOnly
            className="min-h-32 font-mono"
          />
        </div>
      )}
    </div>
  )
}