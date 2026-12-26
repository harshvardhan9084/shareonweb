'use client'

// Fixed Width to CSV — parses fixed-width column text into CSV.
// Runs entirely in the browser; no data ever leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function FixedWidthToCsvTool() {
  const [input, setInput] = useState('')
  const [widthsText, setWidthsText] = useState('')
  const settings = useToolSettings('sow-fixed-width-to-csv-settings-v1', { trim: true })

  const widths = useMemo(() => {
    return widthsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Number(s))
      .filter((n) => Number.isInteger(n) && n > 0)
  }, [widthsText])

  const parse = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some fixed-width text first.')
      return ''
    }
    if (widths.length === 0) {
      toast.error('Enter at least one positive column width.')
      return ''
    }

    const lines = input.split(/\r?\n/).filter((line) => line.trim() !== '')
    const rows = lines.map((line) => {
      const cols: string[] = []
      let offset = 0
      for (const w of widths) {
        const chunk = line.slice(offset, offset + w)
        cols.push(settings.trim ? chunk.trim() : chunk)
        offset += w
      }
      return cols
    })

    const escapeCsv = (value: string) => {
      if (/[",\n]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value
    }

    return rows.map((row) => row.map(escapeCsv).join(',')).join('\n')
  }, [input, widths, settings.trim])

  const result = useMemo(() => parse(), [parse])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('fixed-width-output.csv'))
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
    setWidthsText('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="fixed-input">Fixed-width text</Label>
        <Textarea
          id="fixed-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste fixed-width lines here..."
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="fixed-widths">Column widths (comma-separated)</Label>
        <Input
          id="fixed-widths"
          value={widthsText}
          onChange={(e) => setWidthsText(e.target.value)}
          placeholder="e.g. 10, 15, 8"
          className="min-h-11 font-mono"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} disabled={!result} className="min-h-11 flex-1 sm:flex-none">
          <Copy className="mr-2 h-4 w-4" /> Copy CSV
        </Button>
        <Button onClick={handleDownload} disabled={!result} variant="outline" className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <Button onClick={handleClear} variant="ghost" className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>CSV output</Label>
            <span className="text-xs text-muted-foreground">
              {input.split(/\r?\n/).filter((l) => l.trim()).length} rows × {widths.length} cols
            </span>
          </div>
          <div className="max-h-64 overflow-auto rounded-md border border-border bg-background p-3">
            <pre className="text-xs font-mono whitespace-pre-wrap break-all">{result}</pre>
          </div>
        </div>
      )}
    </div>
  )
}
