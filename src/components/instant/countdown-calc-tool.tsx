'use client'

// Countdown Calculator — shows live time remaining to a deadline in every unit.
// Runs entirely on-device with plain browser APIs; nothing is sent anywhere.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { date: '', time: '12:00' }

export function CountdownCalcTool() {
  const [settings, set] = useToolSettings('countdown-calc', DEFAULTS)
  const [now, setNow] = useState(() => Date.now())
  const [target, setTarget] = useState<number | null>(null)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const run = useCallback(() => {
    if (!settings.date) {
      toast.error('Pick a date first.')
      return
    }
    const combined = new Date(`${settings.date}T${settings.time || '12:00'}`)
    if (isNaN(combined.getTime())) {
      toast.error('That date is not valid.')
      return
    }
    if (combined.getTime() <= Date.now()) {
      toast.error('That moment is already in the past.')
      return
    }
    setTarget(combined.getTime())
  }, [settings.date, settings.time])

  const diff = target !== null ? Math.max(0, target - now) : 0
  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const totalHours = Math.floor(totalSeconds / 3600)
  const totalMinutes = Math.floor(totalSeconds / 60)
  const totalDays = Math.floor(totalSeconds / 86400)

  const summary = `${days}d ${hours}h ${minutes}m ${seconds}s`
  const breakdown = `${totalDays} days • ${totalHours} hours • ${totalMinutes} minutes • ${totalSeconds} seconds`

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="target-date">Target date</Label>
          <Input
            id="target-date"
            type="date"
            value={settings.date}
            onChange={(e) => set({ date: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-time">Target time</Label>
          <Input
            id="target-time"
            type="time"
            value={settings.time}
            onChange={(e) => set({ time: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Start countdown</Button>
      {target !== null && diff > 0 && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="text-3xl font-bold tabular-nums">{summary}</div>
          <div className="text-sm text-muted-foreground">{breakdown}</div>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(`${summary} (${breakdown})`)}
          >
            Copy
          </Button>
        </div>
      )}
      {target !== null && diff === 0 && (
        <div className="rounded-lg border bg-background p-4 text-center">
          <div className="text-2xl font-bold">Time is up!</div>
          <div className="text-sm text-muted-foreground">That moment has arrived.</div>
        </div>
      )}
    </div>
  )
}
