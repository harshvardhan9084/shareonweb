'use client'

// Meeting Agenda Cost — live cost meter for meetings.
// Computes total cost, per-attendee cost, and per-minute cost
// from attendee count, average hourly loaded rate, and minutes.
// All math runs in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { lastOvertime: 0 }

export function MeetingAgendaPricingTool() {
  const [attendees, setAttendees] = useState('8')
  const [rate, setRate] = useState('75')
  const [minutes, setMinutes] = useState('60')
  const [overtime, setOvertime] = useState(0)

  const [settings, set] = useToolSettings('meeting-agenda-pricing', DEFAULTS)

  const parseNumber = (v: string) => {
    const n = Number(v)
    return isFinite(n) && n > 0 ? n : null
  }

  const attendeesN = parseNumber(attendees)
  const rateN = parseNumber(rate)
  const minutesN = parseNumber(minutes)

  const totalMinutes = (minutesN ?? 0) + overtime

  const cost = useMemo(() => {
    if (!attendeesN || !rateN || !minutesN) return null
    const hourlyCost = attendeesN * rateN
    const total = (hourlyCost / 60) * totalMinutes
    return {
      total,
      perAttendee: total / attendeesN,
      perMinute: total / totalMinutes,
      hourlyCost,
    }
  }, [attendeesN, rateN, minutesN, totalMinutes])

  const fmt = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

  const summary = useMemo(() => {
    if (!cost) return ''
    const attendees = attendeesN ?? 0
    const hourly = rateN ?? 0
    return `Meeting cost: ${fmt(cost.total)} (${attendees} attendees × ${fmt(hourly)}/hr × ${totalMinutes} min). Per attendee: ${fmt(cost.perAttendee)}. Per minute: ${fmt(cost.perMinute)}.`
  }, [cost, attendeesN, rateN, totalMinutes])

  const handleCopy = useCallback(async () => {
    if (!summary) {
      toast.error('Fill in attendees, rate, and minutes first.')
      return
    }
    const ok = await copyWithFeedback(summary)
    if (!ok) toast.error('Copy failed — try again.')
  }, [summary])

  const handleClear = useCallback(() => {
    setAttendees('')
    setRate('')
    setMinutes('')
    setOvertime(0)
    set({ lastOvertime: 0 })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No meeting data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="attendees">Number of attendees</Label>
        <Input
          id="attendees"
          type="number"
          min="1"
          placeholder="e.g. 8"
          value={attendees}
          onChange={(e) => setAttendees(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="rate">Average hourly loaded rate (USD)</Label>
        <Input
          id="rate"
          type="number"
          min="0"
          step="0.01"
          placeholder="e.g. 75"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="minutes">Meeting minutes</Label>
        <Input
          id="minutes"
          type="number"
          min="1"
          placeholder="e.g. 60"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="overtime">Overtime (extra minutes) — {overtime} min</Label>
        <Slider
          id="overtime"
          min={0}
          max={120}
          step={5}
          value={[overtime]}
          onValueChange={([v]) => {
            setOvertime(v)
            set({ lastOvertime: v })
          }}
          className="min-h-11"
        />
      </div>

      {cost ? (
        <div className="rounded-lg border bg-background p-4 space-y-2">
          <div className="text-2xl font-bold">{fmt(cost.total)}</div>
          <div className="text-sm text-muted-foreground">
            Total cost · {totalMinutes} min
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <div className="text-muted-foreground">Per attendee</div>
              <div className="font-semibold">{fmt(cost.perAttendee)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Per minute</div>
              <div className="font-semibold">{fmt(cost.perMinute)}</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Enter positive numbers for attendees, rate, and minutes to see the cost.
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={handleCopy} disabled={!cost} className="min-h-11 flex-1">
          Copy summary
        </Button>
        <TwoStepClear
          question="Clear all meeting inputs?"
          onErase={handleClear}
          className="min-h-11"
        />
      </div>

      {summary && (
        <div className="rounded-lg border bg-muted p-3 text-xs break-words">
          {summary}
        </div>
      )}
    </div>
  )
}
