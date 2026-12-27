'use client'

// Subtitle Shifter — shift or scale SRT timings to resync subtitles.
// Everything is parsed and recalculated in the browser with plain string logic.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  offset: '0',
  scale: '1',
  direction: 'forward'
}

function parseTime(t: string): number {
  const parts = t.split(':')
  const sec = parseFloat(parts[2] ?? '0')
  return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + sec
}

function formatTime(total: number): string {
  const ms = Math.round((total - Math.floor(total)) * 1000)
  let s = Math.floor(total)
  const h = Math.floor(s / 3600)
  s %= 3600
  const m = Math.floor(s / 60)
  s %= 60
  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`
}

function shiftSrt(input: string, offsetSec: number, scale: number, forward: boolean): string {
  const lines = input.split(/\r?\n/)
  const out: string[] = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const match = line.match(/^(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})$/)
    if (!match) {
      out.push(line)
      continue
    }
    const start = parseTime(match[1])
    const end = parseTime(match[2])
    const sign = forward ? 1 : -1
    let ns = (start + sign * offsetSec) * scale
    let ne = (end + sign * offsetSec) * scale
    if (ns < 0) ns = 0
    if (ne < 0) ne = 0
    out.push(`${formatTime(ns)} --> ${formatTime(ne)}`)
  }
  return out.join('\n')
}

export function SrtShiftTool() {
  const [input, setInput] = useState('')
  const [preview, setPreview] = useState('')
  const [settings, set] = useToolSettings('srt-shift', DEFAULTS)

  const offsetNum = useMemo(() => parseFloat(settings.offset) || 0, [settings.offset])
  const scaleNum = useMemo(() => {
    const v = parseFloat(settings.scale)
    return v > 0 ? v : 1
  }, [settings.scale])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste an SRT file first.')
      return
    }
    const result = shiftSrt(input, offsetNum, scaleNum, settings.direction === 'forward')
    setPreview(result)
    toast.success('Timings adjusted.')
  }, [input, offsetNum, scaleNum, settings.direction])

  const download = useCallback(() => {
    if (!preview) {
      toast.error('Run the shift first.')
      return
    }
    const blob = new Blob([preview], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'shifted.srt')
  }, [preview])

  const copyText = useCallback(() => {
    if (!preview) {
      toast.error('Run the shift first.')
      return
    }
    copyWithFeedback(preview)
  }, [preview])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your subtitle text is parsed in this tab and never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="srt-input">SRT text</Label>
        <Textarea
          id="srt-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="1\n00:00:01,000 --> 00:00:04,000\nHello world"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="offset">Offset (seconds)</Label>
          <Input
            id="offset"
            type="number"
            step="0.1"
            value={settings.offset}
            onChange={(e) => set({ offset: e.target.value })}
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="scale">Speed multiplier</Label>
          <Input
            id="scale"
            type="number"
            step="0.01"
            min="0.01"
            value={settings.scale}
            onChange={(e) => set({ scale: e.target.value })}
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label>Direction</Label>
          <Select
            value={settings.direction}
            onValueChange={(v) => set({ direction: v })}
          >
            <SelectTrigger id="direction" className="min-h-11 w-full">
              <span>{settings.direction === 'forward' ? 'Add offset' : 'Subtract offset'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="forward">Add offset</SelectItem>
              <SelectItem value="backward">Subtract offset</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Shift timings</Button>
        <Button variant="outline" onClick={download} disabled={!preview} className="min-h-11">
          Download SRT
        </Button>
        <Button variant="outline" onClick={copyText} disabled={!preview} className="min-h-11">
          Copy result
        </Button>
      </div>
      {preview && (
        <div className="space-y-2">
          <Label>Preview (first 6 lines)</Label>
          <pre className="max-h-60 overflow-auto rounded-md border bg-background p-3 font-mono text-xs">
            {preview.split('\n').slice(0, 6).join('\n')}
          </pre>
        </div>
      )}
    </div>
  )
}