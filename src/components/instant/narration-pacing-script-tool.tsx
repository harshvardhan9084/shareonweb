'use client'

// Narration Pacing Script — estimate speaking time and insert visual cue marks
// every 15 seconds. All text processing happens locally in this browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { wpm: 150 }

interface LineTiming {
  lineIndex: number
  text: string
  words: number
  seconds: number
  start: number
  end: number
}

function estimateSeconds(text: string, wpm: number): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  if (words === 0) return 0
  return Math.round((words / wpm) * 60)
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function NarrationPacingScriptTool() {
  const [script, setScript] = useState('')
  const [settings, set] = useToolSettings('narration-pacing-script', DEFAULTS)

  const lines = useMemo(() => script.split('\n'), [script])

  const timings = useMemo<LineTiming[]>(() => {
    const wpm = Math.min(250, Math.max(80, settings.wpm))
    const out: LineTiming[] = []
    let cursor = 0
    for (let i = 0; i < lines.length; i++) {
      const text = lines[i].trim()
      const seconds = estimateSeconds(text, wpm)
      out.push({ lineIndex: i, text, words: text.split(/\s+/).filter(Boolean).length, seconds, start: cursor, end: cursor + seconds })
      cursor += seconds
    }
    return out
  }, [lines, settings.wpm])

  const totalSeconds = useMemo(() => timings.reduce((sum, t) => sum + t.seconds, 0), [timings])

  const cueMarks = useMemo(() => {
    const marks: number[] = []
    for (let t = 15; t < totalSeconds; t += 15) marks.push(t)
    return marks
  }, [totalSeconds])

  const handleExportCsv = useCallback(() => {
    if (script.trim().length === 0) {
      toast.error('Paste your script first.')
      return
    }
    const header = 'Line,Text,Words,Start (s),End (s),Duration (s)'
    const rows = timings.map(t => `${t.lineIndex + 1},"${t.text.replace(/"/g, '""')}",${t.words},${t.start},${t.end},${t.seconds}`)
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('narration-pacing-script.csv', 'narration-pacing-script.csv'))
  }, [script, timings])

  const handleCopySummary = useCallback(() => {
    if (script.trim().length === 0) {
      toast.error('Paste your script first.')
      return
    }
    const summary = `Total duration: ${formatTime(totalSeconds)}\n\n` + timings.map(t => `${formatTime(t.start)} – ${formatTime(t.end)} | ${t.text || '(empty)'}`).join('\n')
    copyWithFeedback(summary)
  }, [script, timings, totalSeconds])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your script text is processed entirely in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="script-input">Script text</Label>
          <TwoStepClear
            question="Clear entire script?"
            onErase={() => setScript('')}
          />
        </div>
        <Textarea
          id="script-input"
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="Paste your narration script here… one paragraph per line."
          className="min-h-40"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="wpm-select">Speaking pace</Label>
        <Select value={String(settings.wpm)} onValueChange={(v) => set({ wpm: Number(v) })}>
          <SelectTrigger id="wpm-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select WPM" />
          </SelectTrigger>
          <SelectContent>
            {[120, 130, 140, 150, 160, 170, 180, 190].map(wpm => (
              <SelectItem key={wpm} value={String(wpm)}>{wpm} WPM</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopySummary} variant="outline" className="min-h-11">Copy timed summary</Button>
        <Button onClick={handleExportCsv} variant="outline" className="min-h-11">Export CSV</Button>
      </div>

      {script.trim().length === 0 ? (
        <div className="rounded-md border border-border bg-background p-4 text-sm text-muted-foreground">
          Paste your script above to see estimated timing and cue marks.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-background p-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span className="font-medium">Total duration: <span className="text-foreground">{formatTime(totalSeconds)}</span></span>
              <span className="font-medium">Cue marks: <span className="text-foreground">{cueMarks.length} every 15s</span></span>
              <span className="font-medium">Pace: <span className="text-foreground">{settings.wpm} WPM</span></span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-background p-3">
              <h3 className="mb-2 text-sm font-semibold">Script</h3>
              <div className="space-y-2">
                {timings.map(t => (
                  <p key={t.lineIndex} className="text-sm leading-relaxed">
                    <span className="text-muted-foreground">{t.lineIndex + 1}.</span> {t.text || <span className="italic text-muted-foreground">(empty line)</span>}
                  </p>
                ))}
              </div>
            </div>
            <div className="rounded-md border border-border bg-background p-3">
              <h3 className="mb-2 text-sm font-semibold">Timing</h3>
              <div className="space-y-2">
                {timings.map(t => (
                  <div key={t.lineIndex} className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-mono text-xs text-muted-foreground">{formatTime(t.start)} – {formatTime(t.end)}</span>
                    <span className="text-muted-foreground">{t.seconds}s</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-md border border-border bg-background p-3">
            <h3 className="mb-2 text-sm font-semibold">Cue marks (every 15s)</h3>
            <div className="flex flex-wrap gap-2">
              {cueMarks.length === 0 ? (
                <span className="text-sm text-muted-foreground">Under 15 seconds total — no cue marks needed.</span>
              ) : (
                cueMarks.map(t => (
                  <span key={t} className="rounded border border-border bg-background px-2 py-1 font-mono text-xs">
                    {formatTime(t)}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
