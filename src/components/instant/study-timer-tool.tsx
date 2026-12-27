'use client'

// Study Session Timer — track study time by subject with live session timings
// and daily totals. Everything is stored in local storage and never leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  subject: 'Math',
  customSubject: '',
  totals: {} as Record<string, number>,
}

const PRESETS = ['Math', 'Science', 'History', 'English', 'Art', 'Other']

function formatTime(ms: number) {
  const totalSec = Math.floor(ms / 1000)
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0')
  const s = String(totalSec % 60).padStart(2, '0')
  return `${m}:${s}`
}

function formatHours(ms: number) {
  const hours = ms / 3600000
  return hours.toFixed(1)
}

export function StudyTimerTool() {
  const [settings, set] = useToolSettings('study-timer', DEFAULTS)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [accumulated, setAccumulated] = useState(0)
  const intervalRef = useRef<number | null>(null)

  const currentSubject = settings.customSubject || settings.subject

  useEffect(() => {
    if (running && startedAt !== null) {
      intervalRef.current = window.setInterval(() => {
        setElapsed(Date.now() - startedAt + accumulated)
      }, 250)
    } else if (intervalRef.current) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current)
    }
  }, [running, startedAt, accumulated])

  const start = useCallback(() => {
    setStartedAt(Date.now())
    setAccumulated(0)
    setElapsed(0)
    setRunning(true)
  }, [])

  const pause = useCallback(() => {
    if (!running) return
    setAccumulated(elapsed)
    setRunning(false)
  }, [running, elapsed])

  const stop = useCallback(() => {
    if (!running) return
    const finalMs = elapsed
    setRunning(false)
    setElapsed(0)
    setAccumulated(0)
    setStartedAt(null)
    if (finalMs < 1000) {
      toast.error('Session too short to log.')
      return
    }
    const current = settings.totals[currentSubject] || 0
    set({ totals: { ...settings.totals, [currentSubject]: current + finalMs } })
    toast.success(`Added ${formatTime(finalMs)} to ${currentSubject}.`)
  }, [running, elapsed, settings.totals, currentSubject, set])

  const clearTotals = useCallback(() => {
    set({ totals: {} })
    toast.success('Daily totals cleared.')
  }, [set])

  const totalAll = Object.values(settings.totals).reduce((a, b) => a + b, 0)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays in this tab and your browser's local storage. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="subject-select">Subject</Label>
          <Select value={settings.subject} onValueChange={(v) => set({ subject: v, customSubject: v === 'Other' ? settings.customSubject : '' })}>
            <SelectTrigger id="subject-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a subject" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {settings.subject === 'Other' && (
          <div className="space-y-2">
            <Label htmlFor="custom-subject">Custom subject</Label>
            <Input
              id="custom-subject"
              value={settings.customSubject}
              onChange={(e) => set({ customSubject: e.target.value })}
              placeholder="e.g. Physics"
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <Card>
        <CardContent className="pt-6 text-center">
          <div className="text-4xl font-mono font-bold tabular-nums">{formatTime(elapsed)}</div>
          <div className="mt-1 text-sm text-muted-foreground">{currentSubject}</div>
          <div className="mt-4 flex justify-center gap-2">
            {!running ? (
              <Button onClick={start} className="min-h-11">Start</Button>
            ) : (
              <>
                <Button onClick={pause} variant="outline" className="min-h-11">Pause</Button>
                <Button onClick={stop} variant="destructive" className="min-h-11">Stop</Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Today&apos;s totals</h3>
          <Badge variant="secondary">{formatHours(totalAll)}h total</Badge>
        </div>

        {Object.entries(settings.totals).length === 0 ? (
          <p className="text-sm text-muted-foreground">No sessions logged yet today.</p>
        ) : (
          <div className="space-y-2">
            {Object.entries(settings.totals).map(([subject, ms]) => (
              <div key={subject} className="flex items-center justify-between rounded-md border px-3 py-2">
                <span className="text-sm font-medium">{subject}</span>
                <span className="text-sm tabular-nums">{formatTime(ms)} · {formatHours(ms)}h</span>
              </div>
            ))}
          </div>
        )}

        {Object.keys(settings.totals).length > 0 && (
          <div className="pt-2">
            <TwoStepClear
              question="Clear all today's totals?"
              onErase={clearTotals}
              confirmLabel="Clear"
              keepLabel="Keep"
            />
          </div>
        )}
      </div>
    </div>
  )
}