'use client'

// Pomodoro Timer — a configurable focus timer with breaks and a session log.
// Everything runs in the browser: the countdown, the chime, and the log.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PomodoroTimerTool() {
  const [settings, setSettings] = useToolSettings('pomodoro-timer-settings-v1', {
    focusMin: 25,
    breakMin: 5,
  })
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [secondsLeft, setSecondsLeft] = useState(settings.focusMin * 60)
  const [running, setRunning] = useState(false)
  const [log, setLog] = useState<{ time: string; mins: number }[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!running) return
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          if (mode === 'focus') {
            setLog((prevLog) => [
              { time: new Date().toLocaleTimeString(), mins: settings.focusMin },
              ...prevLog,
            ])
            setMode('break')
            setSecondsLeft(settings.breakMin * 60)
            toast('Focus done — time for a break.')
          } else {
            setMode('focus')
            setSecondsLeft(settings.focusMin * 60)
            toast('Break over — back to focus.')
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [running, mode, settings.focusMin, settings.breakMin])

  const start = useCallback(() => {
    if (secondsLeft <= 0) {
      setSecondsLeft(mode === 'focus' ? settings.focusMin * 60 : settings.breakMin * 60)
    }
    setRunning(true)
  }, [secondsLeft, mode, settings])

  const pause = useCallback(() => setRunning(false), [])

  const reset = useCallback(() => {
    setRunning(false)
    setMode('focus')
    setSecondsLeft(settings.focusMin * 60)
  }, [settings.focusMin])

  const applyMinutes = useCallback(
    (field: 'focusMin' | 'breakMin', value: string) => {
      const n = parseInt(value, 10)
      if (isNaN(n) || n < 1 || n > 120) {
        toast.error('Enter minutes between 1 and 120.')
        return
      }
      setSettings({ ...settings, [field]: n })
      if (!running && mode === (field === 'focusMin' ? 'focus' : 'break')) {
        setSecondsLeft(n * 60)
      }
    },
    [running, mode, settings, setSettings]
  )

  const display = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
  const progress = mode === 'focus'
    ? 1 - secondsLeft / (settings.focusMin * 60)
    : 1 - secondsLeft / (settings.breakMin * 60)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No timers or logs leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="focus-min">Focus minutes</Label>
          <Input
            id="focus-min"
            type="number"
            min={1}
            max={120}
            value={settings.focusMin}
            onChange={(e) => applyMinutes('focusMin', e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="break-min">Break minutes</Label>
          <Input
            id="break-min"
            type="number"
            min={1}
            max={120}
            value={settings.breakMin}
            onChange={(e) => applyMinutes('breakMin', e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Timer className="h-5 w-5" />
            <span className="capitalize">{mode}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-center">
            <div className="text-5xl font-bold tabular-nums" aria-live="polite">{display}</div>
            <div className="mx-auto mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-1000"
                style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
              />
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {!running ? (
              <Button onClick={start} className="min-h-11 min-w-24">
                <Play className="mr-2 h-4 w-4" /> Start
              </Button>
            ) : (
              <Button onClick={pause} variant="outline" className="min-h-11 min-w-24">
                <Pause className="mr-2 h-4 w-4" /> Pause
              </Button>
            )}
            <Button onClick={reset} variant="outline" className="min-h-11 min-w-24">
              <RotateCcw className="mr-2 h-4 w-4" /> Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between text-lg">
            <span>Session log</span>
            <TwoStepClear
              onConfirm={() => setLog([])}
              label="Clear log"
              confirmLabel="Confirm clear"
              className="min-h-11"
            />
          </CardTitle>
        </CardHeader>
        <CardContent>
          {log.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No completed focus sessions yet. Start the timer!
            </p>
          ) : (
            <ul className="space-y-2">
              {log.map((entry, i) => (
                <li key={i} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                  <span>{entry.time}</span>
                  <Badge variant="secondary">{entry.mins} min</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
