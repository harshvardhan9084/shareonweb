'use client'

// Subtitle Shifter — Shift or scale SRT subtitle timings to resync with a video.
// This tool parses SRT files, adjusts each cue's timestamps by a millisecond offset
// and/or a speed factor, and outputs corrected SRT. All processing happens locally
// with plain browser APIs — nothing is ever uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Download, Captions } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Cue {
  index: number
  start: number // ms
  end: number // ms
  text: string
}

function parseTime(ts: string): number {
  const parts = ts.trim().split(':')
  if (parts.length !== 3) return NaN
  const h = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10)
  const secParts = parts[2].split(',')
  const s = parseInt(secParts[0], 10)
  const ms = parseInt(secParts[1], 10)
  if (isNaN(h) || isNaN(m) || isNaN(s) || isNaN(ms)) return NaN
  return h * 3600000 + m * 60000 + s * 1000 + ms
}

function formatTime(ms: number): string {
  const safeMs = Math.max(0, ms)
  const h = Math.floor(safeMs / 3600000)
  const m = Math.floor((safeMs % 3600000) / 60000)
  const s = Math.floor((safeMs % 60000) / 1000)
  const milli = safeMs % 1000
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(milli).padStart(3, '0')}`
}

function parseSrt(content: string): Cue[] {
  const blocks = content.trim().split(/\n\s*\n/)
  const cues: Cue[] = []
  for (const block of blocks) {
    const lines = block.split('\n')
    if (lines.length < 2) continue
    const indexMatch = lines[0].match(/^\d+$/)
    const timeMatch = lines[1].match(/(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})/)
    if (!indexMatch || !timeMatch) continue
    const start = parseTime(timeMatch[1])
    const end = parseTime(timeMatch[2])
    if (isNaN(start) || isNaN(end) || end <= start) continue
    const text = lines.slice(2).join('\n')
    cues.push({ index: parseInt(indexMatch[0], 10), start, end, text })
  }
  return cues
}

function applyTransform(cue: Cue, shiftMs: number, speed: number): Cue {
  const newStart = Math.max(0, Math.round((cue.start + shiftMs) / speed))
  const newEnd = Math.max(0, Math.round((cue.end + shiftMs) / speed))
  return { ...cue, start: newStart, end: Math.max(newStart, newEnd) }
}

export function SrtShiftTool() {
  const [input, setInput] = useState('')
  const [shiftMs, setShiftMs] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [settings, setSettings] = useToolSettings('srt-shift', { shiftMs: 0, speed: 1 })

  const cues = useMemo(() => parseSrt(input), [input])

  const shiftedCues = useMemo(
    () => cues.map((c) => applyTransform(c, shiftMs, speed)),
    [cues, shiftMs, speed]
  )

  const output = useMemo(() => {
    if (!shiftedCues.length) return ''
    return shiftedCues
      .map((c) => `${c.index}\n${formatTime(c.start)} --> ${formatTime(c.end)}\n${c.text}`)
      .join('\n\n')
  }, [shiftedCues])

  const previewLines = useMemo(() => {
    if (!shiftedCues.length) return []
    return shiftedCues.slice(0, 5).map(
      (c) => `${formatTime(c.start)} --> ${formatTime(c.end)}  ${c.text.split('\n')[0]}`
    )
  }, [shiftedCues])

  const handleShiftChange = useCallback((value: string) => {
    const n = parseInt(value, 10)
    const safe = isNaN(n) ? 0 : n
    setShiftMs(safe)
    settings.shiftMs = safe
  }, [settings])

  const handleSpeedChange = useCallback((value: string) => {
    const n = parseFloat(value)
    if (!isNaN(n) && n > 0) {
      setSpeed(n)
      settings.speed = n
    } else {
      setSpeed(1)
      settings.speed = 1
      toast.error('Speed must be a positive number.')
    }
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Paste a valid SRT file first.')
      return
    }
    const blob = new Blob([output], { type: 'application/x-subrip' })
    downloadBlob(blob, safeFilename('shifted-subtitles.srt'))
  }, [output])

  const handleCopy = useCallback(() => {
    if (!output) {
      toast.error('Paste a valid SRT file first.')
      return
    }
    copyWithFeedback(output)
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your subtitles never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="srt-input">SRT content</Label>
        <Textarea
          id="srt-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your SRT subtitles here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shift-ms">Shift (ms)</Label>
          <Input
            id="shift-ms"
            type="number"
            value={shiftMs}
            onChange={(e) => handleShiftChange(e.target.value)}
            className="min-h-11"
            placeholder="e.g. -500 or 1000"
          />
          <p className="text-xs text-muted-foreground">Negative moves earlier, positive later.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="speed-factor">Speed factor</Label>
          <Input
            id="speed-factor"
            type="number"
            step="0.01"
            value={speed}
            onChange={(e) => handleSpeedChange(e.target.value)}
            className="min-h-11"
            placeholder="e.g. 1.0"
          />
          <p className="text-xs text-muted-foreground">1.0 = no change.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy output</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download SRT
        </Button>
      </div>
      {previewLines.length > 0 && (
        <div className="rounded-md border bg-background p-4">
          <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
            <Captions className="h-4 w-4" />
            <span>Preview (first {previewLines.length} lines)</span>
          </div>
          <ul className="space-y-1 font-mono text-xs">
            {previewLines.map((line, i) => (
              <li key={i} className="break-all">{line}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}