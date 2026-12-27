'use client'

// Quiz Timer — set a time limit and question count to get per-question pacing,
// with a live countdown that changes color, supports pause/reset/add-time,
// and emits a soft beep via Web Audio in the final ten seconds.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minutes: 10, questions: 10 }

const pad = (n: number) => n.toString().padStart(2, '0')

export function QuizTimerTool() {
  const [settings, set] = useToolSettings('quiz-timer', DEFAULTS)
  const [totalSeconds, setTotalSeconds] = useState(settings.minutes * 60)
  const [remaining, setRemaining] = useState(settings.minutes * 60)
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const intervalRef = useRef<number | null>(null)

  const total = Math.max(1, settings.minutes) * 60
  const questions = Math.max(1, settings.questions)
  const perQuestion = Math.round(total / questions)
  const minutesLeft = Math.floor(remaining / 60)
  const secondsLeft = remaining % 60
  const progress = total > 0 ? elapsed / total : 0

  const stopInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const beep = useCallback(() => {
    try {
      const ctx = new AudioContext()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.1, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.3)
    } catch {
      // Audio unavailable, ignore
    }
  }, [])

  const start = useCallback(() => {
    if (running) return
    setRunning(true)
    setPaused(false)
    intervalRef.current = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          stopInterval()
          setRunning(false)
          return 0
        }
        if (prev <= 11) beep()
        return prev - 1
      })
      setElapsed((prev) => prev + 1)
    }, 1000)
  }, [running, stopInterval, beep])

  const pause = useCallback(() => {
    stopInterval()
    setRunning(false)
    setPaused(true)
  }, [stopInterval])

  const reset = useCallback(() => {
    stopInterval()
    setRunning(false)
    setPaused(false)
    setRemaining(total)
    setElapsed(0)
    toast('Timer reset')
  }, [stopInterval, total])

  const addTime = useCallback(() => {
    setRemaining((prev) => prev + 60)
    setTotalSeconds((prev) => prev + 60)
    toast('Added 1 minute')
  }, [])

  useEffect(() => {
    return () => stopInterval()
  }, [stopInterval])

  const colorClass =
    remaining <= 10 ? 'bg-red-500' : remaining <= 30 ? 'bg-amber-500' : 'bg-green-500'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your settings are saved only on this device." />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="minutes">Time limit (minutes)</Label>
          <Input
            id="minutes"
            type="number"
            min={1}
            max={120}
            value={settings.minutes}
            onChange={(e) => {
              const v = Math.max(1, Math.min(120, Number(e.target.value) || 1))
              set({ minutes: v })
              setTotalSeconds(v * 60)
              if (!running) {
                setRemaining(v * 60)
                setElapsed(0)
              }
            }}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="questions">Number of questions</Label>
          <Input
            id="questions"
            type="number"
            min={1}
            max={200}
            value={settings.questions}
            onChange={(e) => {
              const v = Math.max(1, Math.min(200, Number(e.target.value) || 1))
              set({ questions: v })
            }}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border p-4 text-center">
        <div className={`mx-auto mb-2 h-3 w-full rounded-full ${colorClass}`} />
        <div className="text-4xl font-bold tabular-nums">
          {pad(minutesLeft)}:{pad(secondsLeft)}
        </div>
        <div className="mt-1 text-sm text-muted-foreground">
          {running ? 'Running' : paused ? 'Paused' : 'Ready'} · {progress > 0 ? Math.round(progress * 100) : 0}% elapsed
        </div>
        <div className="mt-2 text-sm">
          Per question: ~{perQuestion}s · {questions} questions
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {!running ? (
          <Button onClick={start} className="min-h-11 flex-1 sm:flex-none">
            {paused ? 'Resume' : 'Start'}
          </Button>
        ) : (
          <Button onClick={pause} variant="outline" className="min-h-11 flex-1 sm:flex-none">
            Pause
          </Button>
        )}
        <Button onClick={reset} variant="outline" className="min-h-11 flex-1 sm:flex-none">
          Reset
        </Button>
        <Button onClick={addTime} variant="outline" className="min-h-11 flex-1 sm:flex-none">
          +1 min
        </Button>
      </div>
    </div>
  )
}
