'use client'

// List Alphabetizer — sorts a list of lines alphabetically with natural number
// ordering, case-insensitive comparison, ascending/descending, and duplicate
// removal. All sorting happens in this tab with plain JS — no data leaves the
// device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Copy, Download, ListChecks } from 'lucide-react'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { direction: 'asc', removeDuplicates: false }

function naturalCompare(a: string, b: string): number {
  const re = /(\d+)|(\D+)/g
  const aParts = a.match(re) || []
  const bParts = b.match(re) || []
  const len = Math.min(aParts.length, bParts.length)
  for (let i = 0; i < len; i++) {
    const aNum = /^\d+$/.test(aParts[i])
    const bNum = /^\d+$/.test(bParts[i])
    if (aNum && bNum) {
      const diff = parseInt(aParts[i], 10) - parseInt(bParts[i], 10)
      if (diff !== 0) return diff
    } else {
      const cmp = aParts[i].localeCompare(bParts[i], undefined, { sensitivity: 'base' })
      if (cmp !== 0) return cmp
    }
  }
  return aParts.length - bParts.length
}

export function ListAlphabetizerTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('list-alphabetizer', DEFAULTS)

  const sorted = useMemo(() => {
    const lines = input.split('\n').map((l) => l.trim()).filter((l) => l.length > 0)
    if (lines.length === 0) return ''
    const unique = settings.removeDuplicates ? Array.from(new Set(lines)) : lines
    const factor = settings.direction === 'desc' ? -1 : 1
    const result = [...unique].sort((a, b) => factor * naturalCompare(a, b))
    return result.join('\n')
  }, [input, settings.direction, settings.removeDuplicates])

  const handleCopy = useCallback(() => {
    if (!sorted) {
      toast.error('Nothing to copy — enter a list first.')
      return
    }
    copyWithFeedback(sorted)
  }, [sorted])

  const handleDownload = useCallback(() => {
    if (!sorted) {
      toast.error('Nothing to download — enter a list first.')
      return
    }
    const blob = new Blob([sorted], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'alphabetized-list.txt')
  }, [sorted])

  const handleClear = useCallback(() => {
    setInput('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="list-input">Your list (one item per line)</Label>
        <Textarea
          id="list-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="apple\nBanana\ncherry\nDate 2\ndate 10"
          rows={8}
          className="min-h-44"
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Label htmlFor="direction-select">Direction</Label>
            <Select
              value={settings.direction}
              onValueChange={(v) => set({ direction: v })}
            >
              <SelectTrigger id="direction-select" className="min-h-11 w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="asc">Ascending</SelectItem>
                <SelectItem value="desc">Descending</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium min-h-11">
            <Switch
              checked={settings.removeDuplicates}
              onCheckedChange={(v) => set({ removeDuplicates: v })}
            />
            Remove duplicates
          </label>
        </div>
        <div className="flex gap-2">
          <TwoStepClear
            question="Clear the list?"
            onErase={handleClear}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="rounded-md border bg-background p-3">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium">
          <ListChecks className="h-4 w-4 text-muted-foreground" />
          <span>Alphabetized result</span>
          <span className="ml-auto text-xs text-muted-foreground">
            {sorted ? `${sorted.split('\n').length} items` : 'No items'}
          </span>
        </div>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-sm">
          {sorted || 'Your sorted list will appear here.'}
        </pre>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Button onClick={handleCopy} variant="outline" className="min-h-11 flex-1 sm:flex-none">
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </Button>
          <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1 sm:flex-none">
            <Download className="mr-2 h-4 w-4" />
            Download .txt
          </Button>
        </div>
      </div>
    </div>
  )
}
