'use client'

// Pomodoro Timer — configurable focus timer with breaks and a session log.
// Uses the browser timer entirely; no network or server involvement.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { focusMin: 25, breakMin: 5 }

export function PomodoroTimerTool() {
  const [settings, set] = useToolSettings('pomodoro-timer', DEFAULTS)
  const [secondsLeft, setSecondsLeft] = useState(settings.focusMin * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [log, setLog] = useState<{ time: string; type: string }[]>([])
  const intervalRef = useRef<number | null>(null)

  const totalSeconds = isBreak ? settings.breakMin * 60 : settings.focusMin * 60

  const stopTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setIsRunning(false)
  }, [])

  const resetTimer = useCallback(() => {
    stopTimer()
    setIsBreak(false)
    setSecondsLeft(settings.focusMin * 60)
  }, [settings.focusMin, stopTimer])

  const handleComplete = useCallback(() => {
    const now = new Date()
    const label = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    if (!isBreak) {
      setLog((prev) => [{ time: label, type: 'Focus' }, ...prev])
      setIsBreak(true)
      setSecondsLeft(settings.breakMin * 60)
      toast.success('Focus done — break time!')
    } else {
      setIsBreak(false)
      setSecondsLeft(settings.focusMin * 60)
      toast.success('Break over — back to focus!')
    }
  }, [isBreak, settings.breakMin, settings.focusMin])

  useEffect(() => {
    if (!isRunning) return
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          stopTimer()
          handleComplete()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current)
    }
  }, [isRunning, handleComplete, stopTimer])

  const toggleRun = useCallback(() => {
    if (secondsLeft <= 0) {
      resetTimer()
      setIsRunning(true)
    } else {
      setIsRunning((prev) => !prev)
    }
  }, [secondsLeft, resetTimer])

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')
  const progress = totalSeconds > 0 ? (secondsLeft / totalSeconds) * 100 : 0
  const progressWidth = `${Math.max(0, Math.min(100, progress))}%`

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="The countdown and session log live only in this tab." />

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="focus-min">Focus (min)</Label>
          <Input
            id="focus-min"
            type="number"
            min={1}
            max={120}
            value={settings.focusMin}
            onChange={(e) => {
              const v = Math.max(1, Math.min(120, Number(e.target.value) || 1))
              set({ focusMin: v })
              stopTimer()
              setIsBreak(false)
              setSecondsLeft(v * 60)
            }}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="break-min">Break (min)</Label>
          <Input
            id="break-min"
            type="number"
            min={1}
            max={60}
            value={settings.breakMin}
            onChange={(e) => {
              const v = Math.max(1, Math.min(60, Number(e.target.value) || 1))
              set({ breakMin: v })
              stopTimer()
              setIsBreak(false)
              setSecondsLeft(settings.focusMin * 60)
            }}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-xl border bg-background p-6 text-center shadow-sm">
        <div className="mb-1 flex items-center justify-center gap-2">
          <Badge variant={isBreak ? 'secondary' : 'default'}>{isBreak ? 'Break' : 'Focus'}</Badge>
        </div>
        <div className="text-5xl font-bold tabular-nums tracking-tight">
          {mm}:{ss}
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: progressWidth }} />
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Button onClick={toggleRun} className="min-h-11">
            {isRunning ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
            {isRunning ? 'Pause' : 'Start'}
          </Button>
          <Button variant="outline" onClick={resetTimer} className="min-h-11">
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">Session Log</h2>
          {log.length > 0 && (
            <TwoStepClear
              question="Clear the session log?"
              onErase={() => {
                setLog([])
                toast.success('Log cleared.')
              }}
            />
          )}
        </div>
        {log.length === 0 ? (
          <p className="text-sm text-muted-foreground">No completed sessions yet. Finish a focus round and it will appear here.</p>
        ) : (
          <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {log.map((entry, i) => (
              <li key={i} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                <span className="font-medium">{entry.type}</span>
                <span className="text-muted-foreground">{entry.time}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
