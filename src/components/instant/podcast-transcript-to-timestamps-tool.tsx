'use client'

// Transcript Timestamp Map — turns a pasted transcript into a timestamped outline by
// distributing the total duration evenly across lines, with click-to-fine-tune offsets.
// Everything runs in this tab: no upload, no server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { start: '00:00:00', end: '01:00:00' }

function toSeconds(t: string): number {
  const parts = t.trim().split(':').map(Number)
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  if (parts.length === 2 && parts.every((n) => !Number.isNaN(n))) return parts[0] * 60 + parts[1]
  return NaN
}

function toTimecode(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00:00'
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = Math.floor(totalSeconds % 60)
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}

export function PodcastTranscriptToTimestampsTool() {
  const [transcript, setTranscript] = useState('')
  const [offsets, setOffsets] = useState<Record<number, number>>({})
  const [settings, set] = useToolSettings('podcast-transcript-to-timestamps', DEFAULTS)

  const startSec = toSeconds(settings.start)
  const endSec = toSeconds(settings.end)
  const totalDuration = endSec - startSec
  const lines = useMemo(() => transcript.split(/\r?\n/).filter((l) => l.trim() !== ''), [transcript])

  const timestamps = useMemo(() => {
    if (lines.length === 0 || !Number.isFinite(totalDuration) || totalDuration <= 0) return []
    const step = totalDuration / lines.length
    return lines.map((_, i) => {
      const base = startSec + i * step
      const offset = offsets[i] ?? 0
      return toTimecode(base + offset)
    })
  }, [lines, startSec, totalDuration, offsets])

  const timestampedOutput = useMemo(() => {
    if (timestamps.length === 0) return ''
    return lines.map((line, i) => `[${timestamps[i]}] ${line}`).join('\n')
  }, [lines, timestamps])

  const handleOffsetClick = useCallback((index: number) => {
    setOffsets((prev) => {
      const current = prev[index] ?? 0
      return { ...prev, [index]: current + 10 } // +10 seconds per click
    })
  }, [])

  const handleDownloadCsv = useCallback(() => {
    if (timestamps.length === 0) {
      toast.error('Paste a transcript and set valid times first.')
      return
    }
    const header = 'timestamp,line\n'
    const rows = lines.map((line, i) => `${timestamps[i]},"${line.replace(/"/g, '""')}"`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('transcript-timestamps.csv', 'transcript-timestamps.csv'))
  }, [lines, timestamps])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your transcript never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="start-time">Start time</Label>
          <Input
            id="start-time"
            value={settings.start}
            onChange={(e) => set({ start: e.target.value })}
            placeholder="00:00:00"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-time">End time</Label>
          <Input
            id="end-time"
            value={settings.end}
            onChange={(e) => set({ end: e.target.value })}
            placeholder="01:00:00"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="transcript">Transcript</Label>
        <Textarea
          id="transcript"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Paste your transcript here. Each line will become a timestamped entry."
          rows={8}
          className="min-h-32"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => copyWithFeedback(timestampedOutput)} disabled={!timestampedOutput} className="min-h-11">
          Copy Timestamped Transcript
        </Button>
        <Button variant="outline" onClick={handleDownloadCsv} disabled={timestamps.length === 0} className="min-h-11">
          Download CSV
        </Button>
        <TwoStepClear
          question="Clear transcript and offsets?"
          onErase={() => {
            setTranscript('')
            setOffsets({})
          }}
        />
      </div>

      {timestampedOutput && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="max-h-96 overflow-auto rounded-md border bg-background p-3">
            {lines.map((line, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleOffsetClick(i)}
                className="block w-full text-left px-2 py-1 rounded hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring text-sm min-h-11"
                title="Click to nudge +10s"
              >
                <span className="font-mono text-muted-foreground mr-2">[{timestamps[i]}]</span>
                {line}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Click any line to add 10 seconds to its timestamp.</p>
        </div>
      )}

      {!Number.isFinite(totalDuration) || totalDuration <= 0 ? (
        <p className="text-sm text-destructive">Enter valid start and end times (HH:MM:SS or MM:SS).</p>
      ) : null}
    </div>
  )
}