'use client'

// Sleep Cycle Calculator — computes bedtimes that land on light sleep phases
// using 90-minute sleep cycles, entirely in the browser on this device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SleepCycleCalcTool() {
  const [wakeTime, setWakeTime] = useState('07:00')
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  const [settings, setSettings] = useToolSettings('sleep-cycle-calc', {
    fallAsleep: 15,
    cycles: 5,
  })

  const cycleMinutes = 90

  const parseTime = useCallback((t: string): number => {
    if (!t || !/^\d{2}:\d{2}$/.test(t)) return NaN
    const [h, m] = t.split(':').map(Number)
    if (h < 0 || h > 23 || m < 0 || m > 59) return NaN
    return h * 60 + m
  }, [])

  const results = useMemo(() => {
    const wake = parseTime(wakeTime)
    if (isNaN(wake)) return []
    const list: { time: string; label: string; minutes: number }[] = []
    for (let i = 1; i <= settings.cycles; i++) {
      const bedtime = (wake - settings.fallAsleep - cycleMinutes * i + 1440) % 1440
      const h = Math.floor(bedtime / 60)
      const m = bedtime % 60
      list.push({
        time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
        label: `Cycle ${i} (${i * 1.5} h)`,
        minutes: bedtime,
      })
    }
    return list
  }, [wakeTime, settings.fallAsleep, settings.cycles, parseTime])

  const handleCopy = useCallback(async (text: string, index: number) => {
    await copyWithFeedback(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }, [])

  const handleWakeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setWakeTime(v)
    if (!/^\d{2}:\d{2}$/.test(v)) {
      toast.error('Enter a valid time like 07:00.')
    }
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="wake-time">I need to wake at</Label>
        <Input
          id="wake-time"
          type="time"
          value={wakeTime}
          onChange={handleWakeChange}
          className="min-h-11"
          aria-describedby="wake-hint"
        />
        <p id="wake-hint" className="text-xs text-muted-foreground">
          Use 24-hour format.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="fall-asleep">Minutes to fall asleep</Label>
        <div className="flex items-center gap-3">
          <Input
            id="fall-asleep"
            type="range"
            min={5}
            max={60}
            step={5}
            value={settings.fallAsleep}
            onChange={(e) => setSettings({ fallAsleep: Number(e.target.value) })}
            className="min-h-11 flex-1"
          />
          <span className="w-12 text-right text-sm tabular-nums">{settings.fallAsleep}m</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="cycles">Sleep cycles</Label>
        <Select
          id="cycles"
          value={String(settings.cycles)}
          onValueChange={(v) => setSettings({ cycles: Number(v) })}
          className="min-h-11"
        >
          <option value="4">4 cycles (6 hrs)</option>
          <option value="5">5 cycles (7.5 hrs)</option>
          <option value="6">6 cycles (9 hrs)</option>
        </Select>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium">Suggested bedtimes</h2>
        {results.length === 0 ? (
          <p className="text-sm text-muted-foreground">Enter a valid wake time to see suggestions.</p>
        ) : (
          <ul className="space-y-2">
            {results.map((r, i) => (
              <li key={r.time} className="flex items-center gap-2 rounded-md border bg-background p-2">
                <div className="flex-1">
                  <p className="text-base font-semibold tabular-nums">{r.time}</p>
                  <p className="text-xs text-muted-foreground">{r.label}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => handleCopy(r.time, i)}
                  aria-label={`Copy bedtime ${r.time}`}
                >
                  {copiedIndex === i ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span className="ml-2 hidden sm:inline">{copiedIndex === i ? 'Copied' : 'Copy'}</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
