'use client'

// Delay Time Calculator — sync delay and reverb times to BPM note divisions.
// Runs entirely in this browser tab; no server, no upload.

import { useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  bpm: '120',
  note: 'dotted-eighth',
}

const NOTES = [
  { value: 'quarter', label: 'Quarter note', divisor: 4 },
  { value: 'eighth', label: 'Eighth note', divisor: 8 },
  { value: 'sixteenth', label: 'Sixteenth note', divisor: 16 },
  { value: 'dotted-eighth', label: 'Dotted eighth', divisor: 8 / 1.5 },
  { value: 'dotted-quarter', label: 'Dotted quarter', divisor: 4 / 1.5 },
  { value: 'triplet-eighth', label: 'Eighth triplet', divisor: 8 * 1.5 },
]

export function DelayTimeCalcTool() {
  const [settings, set] = useToolSettings('delay-time-calc', DEFAULTS)

  const bpm = parseFloat(settings.bpm)
  const note = NOTES.find((n) => n.value === settings.note) || NOTES[3]

  const ms = !isNaN(bpm) && bpm > 0 && bpm <= 300 ? Math.round(60000 / bpm / note.divisor) : null

  const run = useCallback(() => {
    if (ms === null) {
      toast.error('Enter a valid BPM between 20 and 300.')
      return
    }
    copyWithFeedback(String(ms))
    toast.success(`Copied ${ms} ms`)
  }, [ms])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No audio or settings ever leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bpm">Tempo (BPM)</Label>
          <Input
            id="bpm"
            type="number"
            min="20"
            max="300"
            value={settings.bpm}
            onChange={(e) => set({ bpm: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="note-select">Note division</Label>
          <Select value={settings.note} onValueChange={(v) => set({ note: v })}>
            <SelectTrigger id="note-select" className="min-h-11">
              <span>{note.label}</span>
            </SelectTrigger>
            <SelectContent>
              {NOTES.map((n) => (
                <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="rounded-md border bg-background p-4">
        <p className="text-sm text-muted-foreground">Delay time</p>
        <p className="text-3xl font-bold tabular-nums">
          {ms !== null ? `${ms} ms` : '—'}
        </p>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto" disabled={ms === null}>
        Copy ms value
      </Button>
    </div>
  )
}
