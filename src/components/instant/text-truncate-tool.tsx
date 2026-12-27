'use client'

// Text Truncator — cuts text to an exact length with ellipsis and optional word-boundary
// respect. Everything runs in this tab with plain string logic; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { length: 80, ellipsis: true, wordBoundary: true, countEllipsis: true }

export function TextTruncateTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('text-truncate', DEFAULTS)

  const truncated = useMemo(() => {
    if (!text) return ''
    const max = Math.max(0, settings.length)
    const marker = settings.ellipsis ? '…' : ''
    const limit = settings.countEllipsis && marker ? max - marker.length : max
    if (limit <= 0) return marker
    if (text.length <= max) return text
    let cut = text.slice(0, limit)
    if (settings.wordBoundary) {
      const space = cut.lastIndexOf(' ')
      if (space > 0) cut = cut.slice(0, space)
    }
    return cut.trimEnd() + marker
  }, [text, settings])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Enter some text first.')
      return
    }
    if (settings.length <= 0) {
      toast.error('Length must be at least 1.')
      return
    }
    toast.success('Truncated.')
  }, [text, settings])

  const download = useCallback(() => {
    if (!truncated) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([truncated], { type: 'text/plain' }), 'truncated.txt')
  }, [truncated])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="truncate-input">Text</Label>
        <textarea
          id="truncate-input"
          className="min-h-28 w-full rounded-md border border-border bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="Paste or type the text you want to truncate…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="truncate-length">Max length (chars)</Label>
          <Input
            id="truncate-length"
            type="number"
            min={1}
            max={10000}
            value={settings.length}
            onChange={(e) => set({ length: Math.max(1, Number(e.target.value) || 80) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="truncate-ellipsis">Ellipsis style</Label>
          <Select value={settings.ellipsis ? 'on' : 'off'} onValueChange={(v) => set({ ellipsis: v === 'on' })}>
            <SelectTrigger id="truncate-ellipsis" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="on">… (ellipsis)</SelectItem>
              <SelectItem value="off">None</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Switch
            id="word-boundary"
            checked={settings.wordBoundary}
            onCheckedChange={(v) => set({ wordBoundary: v })}
          />
          <Label htmlFor="word-boundary" className="text-sm">Respect word boundaries</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="count-ellipsis"
            checked={settings.countEllipsis}
            onCheckedChange={(v) => set({ countEllipsis: v })}
            disabled={!settings.ellipsis}
          />
          <Label htmlFor="count-ellipsis" className="text-sm">Ellipsis counts toward limit</Label>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Truncate</Button>
        <Button variant="outline" onClick={() => copyWithFeedback(truncated)} disabled={!truncated} className="min-h-11 w-full sm:w-auto">Copy</Button>
        <Button variant="outline" onClick={download} disabled={!truncated} className="min-h-11 w-full sm:w-auto">Download .txt</Button>
        <TwoStepClear
          question="Clear the input text?"
          onErase={() => setText('')}
          className="min-h-11 w-full sm:w-auto"
        />
      </div>

      {truncated && (
        <div className="rounded-md border border-border bg-background p-3">
          <p className="mb-1 text-xs text-muted-foreground">Result — {truncated.length} characters</p>
          <p className="break-words text-sm">{truncated}</p>
        </div>
      )}
    </div>
  )
}