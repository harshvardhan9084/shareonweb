'use client'

// Column Merger — merge two lists of lines side by side with a custom separator.
// Everything runs locally in the browser using plain string operations.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { separator: ' | ' }

const SEPARATORS = [
  { value: ' | ', label: 'Pipe ( | )' },
  { value: ', ', label: 'Comma (, )' },
  { value: '\t', label: 'Tab' },
  { value: ' - ', label: 'Dash ( - )' },
  { value: ' :: ', label: 'Colons ( :: )' },
]

export function ColumnMergerTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [customSep, setCustomSep] = useState('')
  const [settings, set] = useToolSettings('column-merger', DEFAULTS)

  const separator = useMemo(() => {
    if (settings.separator === '__custom__') return customSep
    return settings.separator
  }, [settings.separator, customSep])

  const merged = useMemo(() => {
    const leftLines = left.split(/\r?\n/)
    const rightLines = right.split(/\r?\n/)
    const count = Math.max(leftLines.length, rightLines.length)
    const rows: string[] = []
    for (let i = 0; i < count; i++) {
      const l = leftLines[i] ?? ''
      const r = rightLines[i] ?? ''
      if (l === '' && r === '') continue
      rows.push(l + separator + r)
    }
    return rows.join('\n')
  }, [left, right, separator])

  const handleCopy = useCallback(() => {
    if (!merged) {
      toast.error('Nothing to copy — enter text in at least one list.')
      return
    }
    copyWithFeedback(merged)
  }, [merged])

  const handleDownload = useCallback(() => {
    if (!merged) {
      toast.error('Nothing to download — enter text in at least one list.')
      return
    }
    const blob = new Blob([merged], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'merged-columns.txt')
  }, [merged])

  const handleClear = useCallback(() => {
    setLeft('')
    setRight('')
    setCustomSep('')
    set({ separator: ' | ' })
    toast.success('Cleared both lists.')
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your lists stay in this browser tab — nothing is ever uploaded." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="left-list">Left List</Label>
          <Textarea
            id="left-list"
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            placeholder="One item per line..."
            className="min-h-40 font-mono text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="right-list">Right List</Label>
          <Textarea
            id="right-list"
            value={right}
            onChange={(e) => setRight(e.target.value)}
            placeholder="One item per line..."
            className="min-h-40 font-mono text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="separator-select">Separator</Label>
          <Select value={settings.separator} onValueChange={(v) => set({ separator: v })}>
            <SelectTrigger id="separator-select" className="min-h-11 w-48">
              <SelectValue placeholder="Choose separator" />
            </SelectTrigger>
            <SelectContent>
              {SEPARATORS.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
              <SelectItem value="__custom__">Custom...</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {settings.separator === '__custom__' && (
          <div className="space-y-2">
            <Label htmlFor="custom-separator">Custom Separator</Label>
            <Input
              id="custom-separator"
              value={customSep}
              onChange={(e) => setCustomSep(e.target.value)}
              placeholder="e.g. ||"
              className="min-h-11 w-40"
            />
          </div>
        )}
        <TwoStepClear
          onErase={handleClear}
          question="Clear both lists?"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="merged-output">Merged Output</Label>
          <span className="text-xs text-muted-foreground">{merged.split('\n').filter(Boolean).length} lines</span>
        </div>
        <div className="rounded-md border bg-background p-3">
          <pre id="merged-output" className="max-h-64 overflow-auto whitespace-pre-wrap font-mono text-sm">
            {merged || 'Enter text above to see merged output.'}
          </pre>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy Result</Button>
        <Button onClick={handleDownload} className="min-h-11">Download</Button>
        <DownloadAllButton
          files={merged ? [{ name: 'merged-columns.txt', blob: new Blob([merged], { type: 'text/plain' }) }] : []}
          archiveName="merged-columns.zip"
        />
      </div>
    </div>
  )
}
