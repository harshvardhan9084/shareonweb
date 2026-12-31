'use client'

// Duplicate Paragraph Remover — removes exact duplicate paragraphs while
// preserving the first occurrence's position and formatting. All processing
// happens in this tab with plain browser APIs; nothing is ever sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { cn } from '@/lib/utils'

const DEFAULTS = { caseSensitive: false, trimWhitespace: true }

export function DuplicateParagraphRemoverTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [removed, setRemoved] = useState(0)
  const [hasRun, setHasRun] = useState(false)
  const [settings, set] = useToolSettings('duplicate-paragraph-remover', DEFAULTS)

  const run = useCallback(() => {
    const raw = value.split(/\n+/).filter((p) => p.trim() !== '')
    if (raw.length === 0) {
      toast.error('Paste some paragraphs first.')
      return
    }
    const seen = new Set<string>()
    const kept: string[] = []
    let removedCount = 0
    for (const p of raw) {
      const key = settings.trimWhitespace ? p.trim() : p
      const compareKey = settings.caseSensitive ? key : key.toLowerCase()
      if (seen.has(compareKey)) {
        removedCount++
      } else {
        seen.add(compareKey)
        kept.push(p)
      }
    }
    setResult(kept.join('\n\n'))
    setRemoved(removedCount)
    setHasRun(true)
    if (removedCount === 0) toast.success('No duplicates found.')
    else toast.success(`Removed ${removedCount} duplicate paragraph${removedCount === 1 ? '' : 's'}.`)
  }, [value, settings])

  const originalCount = useMemo(() => value.split(/\n+/).filter((p) => p.trim() !== '').length, [value])
  const cleanedCount = useMemo(() => result === '' ? 0 : result.split(/\n+/).filter((p) => p.trim() !== '').length, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), 'cleaned-paragraphs.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="paragraph-input">Your paragraphs</Label>
        <Textarea
          id="paragraph-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste multiple paragraphs here…"
          className="min-h-40 min-h-11"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="case-select">Matching</Label>
          <Select
            value={settings.caseSensitive ? 'sensitive' : 'insensitive'}
            onValueChange={(v) => set({ caseSensitive: v === 'sensitive' })}
          >
            <SelectTrigger id="case-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="insensitive">Case-insensitive</SelectItem>
              <SelectItem value="sensitive">Case-sensitive</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-md border p-3">
          <div className="space-y-1">
            <Label htmlFor="trim-switch" className="text-sm font-medium">Trim whitespace</Label>
            <p className="text-xs text-muted-foreground">Ignore leading/trailing spaces when comparing</p>
          </div>
          <Switch
            id="trim-switch"
            checked={settings.trimWhitespace}
            onCheckedChange={(checked) => set({ trimWhitespace: checked })}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Remove Duplicates</Button>
        <TwoStepClear
          question="Clear all input and results?"
          onErase={() => { setValue(''); setResult(''); setRemoved(0); setHasRun(false) }}
        />
      </div>
      {hasRun && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-md border p-3 text-sm">
            <span className="font-medium">Result:</span>
            <span className="text-muted-foreground">
              {originalCount} → {cleanedCount} paragraphs, {removed} removed
            </span>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Before</Label>
              <div className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap">
                {value}
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">After</Label>
              <div className={cn('max-h-64 overflow-auto rounded-md border p-3 text-sm whitespace-pre-wrap', 'border-border bg-background')}>
                {result}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy cleaned text
            </Button>
            <DownloadAllButton
              files={[{ name: 'cleaned-paragraphs.txt', blob: new Blob([result], { type: 'text/plain;charset=utf-8' }) }]}
              archiveName="cleaned-paragraphs.zip"
            />
          </div>
        </div>
      )}
    </div>
  )
}
