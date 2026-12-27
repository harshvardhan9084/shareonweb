'use client'

// Random Line Picker — picks random lines from a list with crypto randomness.
// Everything runs on-device using the Web Crypto API.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'pick', count: 1, allowRepeats: false }

function cryptoRandomInt(max: number): number {
  const buf = new Uint32Array(1)
  window.crypto.getRandomValues(buf)
  return buf[0] % max
}

export function TextRandomPickerTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState<string[]>([])
  const [settings, set] = useToolSettings('text-random-picker', DEFAULTS)

  const lines = useMemo(() => {
    return text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
  }, [text])

  const run = useCallback(() => {
    if (lines.length === 0) {
      toast.error('Add at least one line first.')
      return
    }

    if (settings.mode === 'shuffle') {
      const shuffled = [...lines]
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = cryptoRandomInt(i + 1)
        ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
      }
      setResult(shuffled)
      return
    }

    const count = settings.mode === 'winner' ? 1 : Math.min(settings.count, lines.length)
    const picked: string[] = []
    const pool = [...lines]

    for (let i = 0; i < count; i++) {
      const idx = cryptoRandomInt(pool.length)
      picked.push(pool[idx])
      if (!settings.allowRepeats) pool.splice(idx, 1)
      if (pool.length === 0) break
    }

    setResult(picked)
  }, [lines, settings])

  const download = useCallback(() => {
    if (result.length === 0) {
      toast.error('Generate a result first.')
      return
    }
    const blob = new Blob([result.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'random-lines.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All randomness happens on this device using the Web Crypto API. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="line-input">Your list (one item per line)</Label>
        <Textarea
          id="line-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your list here, one item per line..."
          className="min-h-32"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mode-select">Mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
            <SelectTrigger id="mode-select" className="min-h-11 w-full">
              <span>{settings.mode === 'pick' ? 'Pick lines' : settings.mode === 'winner' ? 'Pick winner' : 'Shuffle all'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pick">Pick multiple lines</SelectItem>
              <SelectItem value="winner">Pick one winner</SelectItem>
              <SelectItem value="shuffle">Shuffle entire list</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.mode === 'pick' && (
          <div className="space-y-2">
            <Label htmlFor="count-input">How many lines</Label>
            <input
              id="count-input"
              type="number"
              min={1}
              max={lines.length}
              value={settings.count}
              onChange={(e) => set({ count: Math.max(1, Number(e.target.value) || 1) })}
              className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
            />
          </div>
        )}
      </div>

      {settings.mode === 'pick' && (
        <div className="flex items-center gap-2">
          <input
            id="repeat-check"
            type="checkbox"
            checked={settings.allowRepeats}
            onChange={(e) => set({ allowRepeats: e.target.checked })}
            className="h-4 w-4"
          />
          <Label htmlFor="repeat-check" className="text-sm">Allow repeats</Label>
        </div>
      )}

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        {settings.mode === 'winner' ? 'Pick winner' : settings.mode === 'shuffle' ? 'Shuffle' : 'Pick random lines'}
      </Button>

      {result.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Result {settings.mode === 'winner' ? '— winner' : settings.mode === 'shuffle' ? '— shuffled' : `— ${result.length} picked`}</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.join('\n'))}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                Download
              </Button>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border border-border bg-background p-3">
            {result.map((line, i) => (
              <div key={i} className="border-b border-border py-1 text-sm last:border-b-0">
                {line}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
