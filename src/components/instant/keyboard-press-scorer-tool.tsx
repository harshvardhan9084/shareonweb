'use client'

// Keyboard Press Scorer — captures press/release timestamps as you type, then
// computes speed, rhythm variance, and dwell time into a 0–100 score.
// Everything runs in this tab; no keystrokes leave the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  phrase: 'the quick brown fox jumps over the lazy dog',
}

const PHRASE = 'the quick brown fox jumps over the lazy dog'

export function KeyboardPressScorerTool() {
  const [settings, set] = useToolSettings('keyboard-press-scorer', DEFAULTS)
  const [typed, setTyped] = useState('')
  const [score, setScore] = useState<number | null>(null)
  const [summary, setSummary] = useState('')
  const [tooShort, setTooShort] = useState(false)
  const eventsRef = useRef<{ t: number; down: boolean }[]>([])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key.length === 1) {
      eventsRef.current.push({ t: performance.now(), down: true })
    }
  }, [])

  const handleKeyUp = useCallback((e: React.KeyboardEvent) => {
    if (e.key.length === 1) {
      eventsRef.current.push({ t: performance.now(), down: false })
    }
  }, [])

  const run = useCallback(() => {
    const events = eventsRef.current
    if (events.length < 20) {
      setTooShort(true)
      setScore(null)
      setSummary('')
      toast.error('Sample too short — type at least 20 key events.')
      return
    }
    setTooShort(false)

    // Speed: total time from first to last event, chars typed.
    const firstT = events[0].t
    const lastT = events[events.length - 1].t
    const totalS = (lastT - firstT) / 1000
    const chars = typed.replace(/\s/g, '').length || events.length / 2
    const wpm = totalS > 0 ? Math.round((chars / 5) / (totalS / 60)) : 0

    // Dwell times: down→up pairs per key.
    const downTimes: number[] = []
    let lastDown: number | null = null
    for (const ev of events) {
      if (ev.down) {
        lastDown = ev.t
      } else if (lastDown !== null) {
        downTimes.push((ev.t - lastDown) / 1000)
        lastDown = null
      }
    }
    const avgDwell = downTimes.length
      ? downTimes.reduce((a, b) => a + b, 0) / downTimes.length
      : 0

    // Rhythm variance: inter-press intervals.
    const intervals: number[] = []
    let lastPress: number | null = null
    for (const ev of events) {
      if (ev.down) {
        if (lastPress !== null) intervals.push((ev.t - lastPress) / 1000)
        lastPress = ev.t
      }
    }
    const avgInterval = intervals.length
      ? intervals.reduce((a, b) => a + b, 0) / intervals.length
      : 0
    const variance = intervals.length
      ? intervals.reduce((a, b) => a + (b - avgInterval) ** 2, 0) / intervals.length
      : 0

    // Normalize to 0–100.
    const speedScore = Math.min(100, (wpm / 80) * 50)
    const varScore = Math.max(0, 30 - variance * 500)
    const dwellScore = Math.max(0, 20 - Math.abs(avgDwell - 0.1) * 200)
    const finalScore = Math.round(Math.min(100, speedScore + varScore + dwellScore))

    const lines = [
      `Typing score: ${finalScore}/100`,
      `Speed: ${wpm} WPM`,
      `Rhythm variance: ${variance.toFixed(4)}`,
      `Avg dwell: ${(avgDwell * 1000).toFixed(0)} ms`,
      `Events: ${events.length}`,
    ]
    const text = lines.join('\n')

    setScore(finalScore)
    setSummary(text)
  }, [typed])

  const reset = useCallback(() => {
    eventsRef.current = []
    setTyped('')
    setScore(null)
    setSummary('')
    setTooShort(false)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Keystroke timings are recorded in this tab and never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="phrase">Phrase to type</Label>
        <div className="rounded-md border bg-muted p-3 text-sm">{settings.phrase}</div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="typed">Type here</Label>
        <textarea
          id="typed"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          placeholder="Start typing the phrase above…"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Score my typing</Button>
        <Button variant="outline" onClick={reset} className="min-h-11 w-full sm:w-auto">Reset</Button>
      </div>
      {tooShort && (
        <p className="text-sm text-muted-foreground">Sample too short — keep typing.</p>
      )}
      {score !== null && (
        <div className="space-y-3 rounded-md border p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Score</span>
            <span className="text-2xl font-bold">{score}/100</span>
          </div>
          <Progress value={score} className="h-3" />
          <pre className="whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{summary}</pre>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(summary)}>
            Copy summary
          </Button>
        </div>
      )}
    </div>
  )
}
