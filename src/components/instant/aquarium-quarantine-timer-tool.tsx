'use client'

// Quarantine Tank Timer — a 14/21-day countdown with daily checkpoints
// for new fish quarantine. Everything runs on-device via localStorage.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  duration: 14,
  fishCount: 1,
  noMeds: false,
  startDate: null as string | null,
  dayLog: {} as Record<number, string>,
}

const PRESET_NOTES = ['no flashing', 'eating', 'breathing normal', 'swimming fine', 'hiding']

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

export function AquariumQuarantineTimerTool() {
  const [settings, set] = useToolSettings('aquarium-quarantine-timer', DEFAULTS)
  const [note, setNote] = useState('')

  const dayIndex = useMemo(() => {
    if (!settings.startDate) return 0
    const diff = Math.floor((Date.now() - new Date(settings.startDate).getTime()) / 86400000)
    return Math.min(Math.max(diff + 1, 0), settings.duration)
  }, [settings.startDate, settings.duration])

  const isRunning = !!settings.startDate
  const isComplete = isRunning && dayIndex >= settings.duration
  const over28 = isRunning && dayIndex > 28

  const start = useCallback(() => {
    if (settings.fishCount < 1) {
      toast.error('Enter at least one fish.')
      return
    }
    set({ startDate: todayKey(), dayLog: {} })
    toast.success(`Quarantine started — ${settings.duration} days.`)
  }, [settings.fishCount, settings.duration, set])

  const logToday = useCallback(() => {
    if (!isRunning) return
    const noteText = note.trim() || PRESET_NOTES[dayIndex % PRESET_NOTES.length]
    set({ dayLog: { ...settings.dayLog, [dayIndex]: noteText } })
    setNote('')
    toast.success('Day logged.')
  }, [isRunning, dayIndex, note, settings.dayLog, set])

  const reset = useCallback(() => {
    set({ startDate: null, dayLog: {} })
    toast.info('Timer reset.')
  }, [set])

  const progressPct = isRunning ? Math.min((dayIndex / settings.duration) * 100, 100) : 0
  const daysLeft = isRunning ? Math.max(settings.duration - dayIndex, 0) : settings.duration

  const summary = isRunning
    ? `Day ${dayIndex} of ${settings.duration} — ${daysLeft} days left`
    : `${settings.duration}-day quarantine ready`

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your quarantine schedule and log live in this browser's local storage." />

      <div className="space-y-2">
        <Label htmlFor="fish-count">Fish species count</Label>
        <Input
          id="fish-count"
          type="number"
          min={1}
          max={50}
          value={settings.fishCount}
          onChange={(e) => set({ fishCount: Math.min(50, Math.max(1, Number(e.target.value) || 1)) })}
          className="min-h-11"
          disabled={isRunning}
        />
      </div>

      <div className="space-y-2">
        <Label id="duration-label">Quarantine duration</Label>
        <Select
          value={String(settings.duration)}
          onValueChange={(v) => set({ duration: Number(v) })}
          disabled={isRunning}
        >
          <SelectTrigger id="duration-select" className="min-h-11" aria-labelledby="duration-label">
            <span>{settings.duration} days</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="14">14 days</SelectItem>
            <SelectItem value="21">21 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="no-meds" className="flex-1">No-meds mode</Label>
        <Switch
          id="no-meds"
          checked={settings.noMeds}
          onCheckedChange={(v) => set({ noMeds: v })}
          disabled={isRunning}
        />
      </div>

      {!isRunning && (
        <Button onClick={start} className="min-h-11 w-full sm:w-auto">
          Start quarantine
        </Button>
      )}

      {isRunning && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <Badge variant="outline">{summary}</Badge>
            {over28 && (
              <Badge variant="destructive">Release or extend</Badge>
            )}
          </div>

          <Progress value={progressPct} className="h-2" />

          <div className="relative mx-auto h-32 w-32 rounded-full border-4 border-border">
            <div className="absolute inset-0 flex items-center justify-center text-center">
              <div>
                <p className="text-2xl font-bold">{dayIndex}</p>
                <p className="text-xs text-muted-foreground">of {settings.duration}</p>
              </div>
            </div>
          </div>

          <div className="rounded-md border p-3 space-y-2">
            <p className="text-sm font-medium">Today's checkpoints</p>
            <ul className="list-disc pl-5 text-sm space-y-1">
              <li>Observe symptoms (flashing, lethargy)</li>
              <li>Test water (ammonia, nitrite)</li>
              {!settings.noMeds && <li>Medication dose reminder</li>}
            </ul>
          </div>

          <div className="space-y-2">
            <Label htmlFor="daily-note">Daily note</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                id="daily-note"
                placeholder={PRESET_NOTES[dayIndex % PRESET_NOTES.length]}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="min-h-11 flex-1"
              />
              <Button onClick={logToday} className="min-h-11">Log</Button>
            </div>
          </div>

          {Object.keys(settings.dayLog).length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Daily log</p>
              <div className="max-h-40 overflow-y-auto space-y-1 rounded-md border p-2">
                {Object.entries(settings.dayLog).map(([day, text]) => (
                  <div key={day} className="flex justify-between text-sm gap-2">
                    <span className="text-muted-foreground">Day {day}</span>
                    <span className="break-words text-right">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(summary)}
            >
              Copy summary
            </Button>
            <TwoStepClear
              question="Reset the quarantine timer?"
              onErase={reset}
              confirmLabel="Reset"
              keepLabel="Keep"
            />
          </div>
        </div>
      )}
    </div>
  )
}