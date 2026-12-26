'use client'

// Comma Splitter — splits comma-separated text into a clean list or columns.
// Everything is computed locally in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CommaSplitterTool() {
  const [input, setInput] = useState('')
  const settings = useToolSettings('comma-splitter-settings-v1', {
    outputType: 'list',
    columns: 2,
  })

  const items = useMemo(() => {
    return input
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
  }, [input])

  const result = useMemo(() => {
    if (items.length === 0) return ''
    if (settings.outputType === 'list') {
      return items.join('\n')
    }
    const colCount = Math.max(1, settings.columns)
    const rows = Math.ceil(items.length / colCount)
    const grid: string[][] = []
    for (let r = 0; r < rows; r++) {
      const row: string[] = []
      for (let c = 0; c < colCount; c++) {
        const idx = c * rows + r
        row.push(idx < items.length ? items[idx] : '')
      }
      grid.push(row)
    }
    return grid.map((row) => row.join('\t')).join('\n')
  }, [items, settings.outputType, settings.columns])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy — type some comma-separated text first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — type some comma-separated text first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('comma-splitter-output.txt'))
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
    toast('Input cleared.')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="This tool runs entirely in your tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="comma-input">Comma-separated text</Label>
        <Textarea
          id="comma-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="apple, banana, cherry, date"
          className="min-h-32"
        />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="output-type">Output</Label>
          <Select
            value={settings.outputType}
            onValueChange={(v: 'list' | 'table') => settings.set({ outputType: v })}
          >
            <SelectTrigger id="output-type" className="w-40 min-h-11">
              <SelectValue placeholder="Output type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="list">List</SelectItem>
              <SelectItem value="table">Table</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.outputType === 'table' && (
          <div className="space-y-2">
            <Label htmlFor="columns">Columns</Label>
            <Select
              value={String(settings.columns)}
              onValueChange={(v) => settings.set({ columns: parseInt(v, 10) })}
            >
              <SelectTrigger id="columns" className="w-24 min-h-11">
                <SelectValue placeholder="Columns" />
              </SelectTrigger>
              <SelectContent>
                {[2, 3, 4, 5].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <Button variant="outline" onClick={handleClear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Result</Label>
          <span className="text-sm text-muted-foreground">{items.length} item{items.length === 1 ? '' : 's'}</span>
        </div>
        <div className="rounded-md border bg-background p-3 min-h-24 max-h-64 overflow-auto">
          {result ? (
            <pre className="text-sm whitespace-pre-wrap break-all">{result}</pre>
          ) : (
            <p className="text-sm text-muted-foreground">Split items will appear here.</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleCopy} className="min-h-11">
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </Button>
          <Button variant="outline" onClick={handleDownload} className="min-h-11">
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
        </div>
      </div>
    </div>
  )
}
