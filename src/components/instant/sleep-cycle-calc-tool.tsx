'use client'

// Sleep Cycle Calculator — suggests bedtimes that land on light sleep phases
// by subtracting whole 90-minute cycles from a chosen wake-up time.
// All math happens in this tab; no data leaves the device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { wakeTime: '07:00', fallAsleep: 15, cycles: 5 }

const CYCLE_MINUTES = 90

export function SleepCycleCalcTool() {
  const [settings, set] = useToolSettings('sleep-cycle-calc', DEFAULTS)

  const wakeMinutes = useMemo(() => {
    const [h, m] = settings.wakeTime.split(':').map(Number)
    if (Number.isNaN(h) || Number.isNaN(m)) return NaN
    return h * 60 + m
  }, [settings.wakeTime])

  const bedtimes = useMemo(() => {
    if (Number.isNaN(wakeMinutes)) return []
    const list: { cycles: number; time: string }[] = []
    for (let i = 1; i <= settings.cycles; i++) {
      const minutes = (wakeMinutes - settings.fallAsleep - i * CYCLE_MINUTES + 1440) % 1440
      const h = Math.floor(minutes / 60)
      const m = minutes % 60
      list.push({
        cycles: i,
        time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      })
    }
    return list
  }, [wakeMinutes, settings.fallAsleep, settings.cycles])

  const copyBedtime = useCallback((time: string) => {
    copyWithFeedback(`Go to bed at ${time}`)
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="This calculator works entirely in your tab — no bedtime data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="wake-time">Wake-up time</Label>
        <Input
          id="wake-time"
          type="time"
          value={settings.wakeTime}
          onChange={(e) => set({ wakeTime: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="fall-asleep">Minutes to fall asleep</Label>
        <Input
          id="fall-asleep"
          type="number"
          min={0}
          max={120}
          value={settings.fallAsleep}
          onChange={(e) => set({ fallAsleep: Number(e.target.value) })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="cycle-count">Number of suggestions</Label>
        <Select value={String(settings.cycles)} onValueChange={(v) => set({ cycles: Number(v) })}>
          <SelectTrigger id="cycle-count" className="min-h-11 w-full">
            <SelectValue placeholder="Select count" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">3</SelectItem>
            <SelectItem value="4">4</SelectItem>
            <SelectItem value="5">5</SelectItem>
            <SelectItem value="6">6</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border bg-background p-4">
        <h3 className="mb-3 text-sm font-medium">Suggested bedtimes</h3>
        {bedtimes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Enter a valid wake-up time to see suggestions.</p>
        ) : (
          <ul className="space-y-2">
            {bedtimes.map((bt) => (
              <li key={bt.cycles} className="flex items-center gap-2">
                <code className="flex-1 rounded-md border bg-background px-3 py-2 text-sm">
                  {bt.time} <span className="text-muted-foreground">({bt.cycles} cycles)</span>
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyBedtime(bt.time)}
                >
                  Copy
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}