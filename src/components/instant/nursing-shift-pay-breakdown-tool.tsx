'use client'

// Nursing Shift Paybreakdown — calculates gross pay with shift differentials,
// break deductions, and midnight crossing splits. All math happens in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rate: '', start: '19:00', end: '07:00', breakMin: '30', differential: '0', weekend: '1.0', holiday: '1.0' }

type Segment = { date: string; start: string; end: string; minutes: number }

export function NursingShiftPayBreakdownTool() {
  const [settings, set] = useToolSettings('nursing-shift-pay-breakdown', DEFAULTS)
  const [result, setResult] = useState<null | { grossBefore: number; grossAfter: number; totalMinutes: number; regularMin: number; diffMin: number; breakMin: number; segments: Segment[]; flagged: boolean }>(null)

  const parseTime = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return h * 60 + m
  }

  const run = useCallback(() => {
    const rate = parseFloat(settings.rate)
    if (!rate || rate <= 0 || isNaN(rate)) {
      toast.error('Enter a valid hourly rate.')
      return
    }
    const startMin = parseTime(settings.start)
    const endMin = parseTime(settings.end)
    if (isNaN(startMin) || isNaN(endMin)) {
      toast.error('Enter valid shift times.')
      return
    }
    const breakMin = parseInt(settings.breakMin, 10) || 0
    if (breakMin < 0) {
      toast.error('Break cannot be negative.')
      return
    }
    const diffPct = parseFloat(settings.differential) || 0
    const weekendMult = parseFloat(settings.weekend) || 1
    const holidayMult = parseFloat(settings.holiday) || 1
    const flagged = breakMin > 60

    let totalMinutes = endMin - startMin
    if (totalMinutes < 0) totalMinutes += 1440

    const segments: Segment[] = []
    if (startMin <= endMin) {
      segments.push({ date: 'Same day', start: settings.start, end: settings.end, minutes: totalMinutes })
    } else {
      const firstMin = 1440 - startMin
      const secondMin = endMin
      segments.push({ date: 'Day 1', start: settings.start, end: '24:00', minutes: firstMin })
      segments.push({ date: 'Day 2', start: '00:00', end: settings.end, minutes: secondMin })
    }

    const workMin = Math.max(0, totalMinutes - breakMin)
    const diffMin = Math.round(workMin * (diffPct / 100))
    const regularMin = workMin - diffMin
    const grossBefore = (workMin / 60) * rate
    const grossAfter = (regularMin / 60) * rate + (diffMin / 60) * rate * (1 + diffPct / 100)

    setResult({ grossBefore, grossAfter, totalMinutes, regularMin, diffMin, breakMin, segments, flagged })
  }, [settings])

  const download = useCallback(() => {
    if (!result) return
    const lines = [
      'Nursing Shift Pay Breakdown',
      `Rate: $${settings.rate}/hr`,
      `Shift: ${settings.start} - ${settings.end}`,
      `Break: ${settings.breakMin} min`,
      `Differential: ${settings.differential}%`,
      `Weekend multiplier: ${settings.weekend}`,
      `Holiday multiplier: ${settings.holiday}`,
      '',
      `Total shift: ${Math.floor(result.totalMinutes / 60)}h ${result.totalMinutes % 60}m`,
      `Gross before differential: $${result.grossBefore.toFixed(2)}`,
      `Gross after differential: $${result.grossAfter.toFixed(2)}`,
      `Regular hours: ${(result.regularMin / 60).toFixed(2)}h`,
      `Differential hours: ${(result.diffMin / 60).toFixed(2)}h`,
      `Break deduction: ${(result.breakMin / 60).toFixed(2)}h`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'nursing-shift-pay.txt')
  }, [result, settings])

  const totalHours = result ? `${Math.floor(result.totalMinutes / 60)}h ${result.totalMinutes % 60}m` : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All pay math runs in this tab — nothing is uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="rate">Hourly rate ($)</Label>
          <Input id="rate" type="number" min="0" step="0.01" placeholder="35.00" value={settings.rate} onChange={(e) => set({ rate: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="differential">Shift differential (%)</Label>
          <Input id="differential" type="number" min="0" step="0.5" placeholder="15" value={settings.differential} onChange={(e) => set({ differential: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="start">Shift start</Label>
          <Input id="start" type="time" value={settings.start} onChange={(e) => set({ start: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end">Shift end</Label>
          <Input id="end" type="time" value={settings.end} onChange={(e) => set({ end: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="break">Break duration (min)</Label>
          <Input id="break" type="number" min="0" step="5" value={settings.breakMin} onChange={(e) => set({ breakMin: e.target.value })} className="min-h-11" />
          {parseInt(settings.breakMin, 10) > 60 && <p className="text-xs text-destructive">Break over 60 min may be a time-clock error.</p>}
        </div>
        <div className="space-y-2">
          <Label>Multipliers</Label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="weekend" className="text-xs">Weekend</Label>
              <Input id="weekend" type="number" min="1" step="0.1" value={settings.weekend} onChange={(e) => set({ weekend: e.target.value })} className="min-h-11" />
            </div>
            <div>
              <Label htmlFor="holiday" className="text-xs">Holiday</Label>
              <Input id="holiday" type="number" min="1" step="0.1" value={settings.holiday} onChange={(e) => set({ holiday: e.target.value })} className="min-h-11" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Calculate pay</Button>
        <TwoStepClear
          question="Clear all values?"
          onErase={() => { setResult(null); set({ rate: '', breakMin: '30', differential: '0', weekend: '1.0', holiday: '1.0' }) }}
        />
      </div>

      {result && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">Total shift: {totalHours}</Badge>
              {result.flagged && <Badge variant="destructive">Break flag</Badge>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">Gross before differential</p>
                <p className="text-2xl font-bold">${result.grossBefore.toFixed(2)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">Gross after differential</p>
                <p className="text-2xl font-bold">${result.grossAfter.toFixed(2)}</p>
              </div>
            </div>
            <Separator />
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span>Regular hours</span><span>{(result.regularMin / 60).toFixed(2)}h</span></div>
              <div className="flex justify-between"><span>Differential hours</span><span>{(result.diffMin / 60).toFixed(2)}h</span></div>
              <div className="flex justify-between"><span>Break deduction</span><span>{(result.breakMin / 60).toFixed(2)}h</span></div>
            </div>
            {result.segments.length > 1 && (
              <div className="rounded-md border p-3 text-sm">
                <p className="font-medium">Midnight split</p>
                {result.segments.map((s) => (
                  <p key={s.date} className="text-muted-foreground">{s.date}: {s.start}–{s.end} ({Math.floor(s.minutes / 60)}h {s.minutes % 60}m)</p>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(`Gross after differential: $${result.grossAfter.toFixed(2)}`)}>Copy result</Button>
              <Button variant="outline" className="min-h-11 flex-1" onClick={download}>Download .txt</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}