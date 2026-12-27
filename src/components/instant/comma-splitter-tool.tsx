'use client'

// Comma Splitter — turns comma-separated text into a clean list or CSV-style
// columns. All processing happens in this tab with plain string APIs.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'list' }

export function CommaSplitterTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('comma-splitter', DEFAULTS)

  const items = useMemo(() => {
    const raw = input.split(',').map((s) => s.trim()).filter(Boolean)
    return raw
  }, [input])

  const outputList = useMemo(() => items.join('\n'), [items])
  const outputCsv = useMemo(() => {
    if (items.length === 0) return ''
    return items.map((item, i) => `${i + 1},${item}`).join('\n')
  }, [items])

  const result = settings.mode === 'csv' ? outputCsv : outputList

  const handleCopy = async () => {
    if (items.length === 0) {
      toast.error('Paste some comma-separated text first.')
      return
    }
    await copyWithFeedback(result)
  }

  const handleDownload = () => {
    if (items.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'comma-splitter.csv')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is split in this tab and never leaves your device." />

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

      <div className="space-y-2">
        <Label htmlFor="mode-select">Output format</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="mode-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="list">Plain list (one per line)</SelectItem>
            <SelectItem value="csv">Two columns (number, item)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">Copy result</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1 sm:flex-none">Download CSV</Button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Output</Label>
          <span className="text-xs text-muted-foreground">{items.length} item{items.length === 1 ? '' : 's'}</span>
        </div>
        <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap">
          {result || 'Your split result will appear here.'}
        </pre>
      </div>
    </div>
  )
}
