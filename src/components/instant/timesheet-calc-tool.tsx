'use client'

// Timesheet Calculator — computes weekly hours from clock in/out times with
// breaks and overtime. All math happens in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Download, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

function parseTime(value: string): number | null {
  if (!value) return null
  const [h, m] = value.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  if (h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

function fmtMinutes(min: number): string {
  const h = Math.floor(Math.abs(min) / 60)
  const m = Math.round(Math.abs(min) % 60)
  return `${min < 0 ? '-' : ''}${h}h ${m.toString().padStart(2, '0')}m`
}

export function TimesheetCalcTool() {
  const [settings, setSettings] = useToolSettings('timesheet-calc', { overtimeThreshold: 40 })
  const [inTimes, setInTimes] = useState<string[]>(Array(7).fill(''))
  const [outTimes, setOutTimes] = useState<string[]>(Array(7).fill(''))
  const [breakMins, setBreakMins] = useState<string[]>(Array(7).fill(''))

  const setAt = useCallback((arr: string[], i: number, v: string, setter: (a: string[]) => void) => {
    const next = [...arr]
    next[i] = v
    setter(next)
  }, [])

  const dayMinutes = useMemo(() => {
    return DAYS.map((_, i) => {
      const inMin = parseTime(inTimes[i])
      const outMin = parseTime(outTimes[i])
      if (inMin === null || outMin === null) return { raw: 0, net: 0, valid: false, error: '' }
      const raw = outMin - inMin
      if (raw <= 0) return { raw: 0, net: 0, valid: false, error: 'Clock out must be after clock in.' }
      const brkRaw = Number(breakMins[i])
      const brk = Number.isFinite(brkRaw) && brkRaw > 0 ? Math.min(brkRaw, raw) : 0
      if (Number.isNaN(Number(breakMins[i])) && breakMins[i] !== '') {
        return { raw: 0, net: 0, valid: false, error: 'Break must be a number.' }
      }
      return { raw, net: raw - brk, valid: true, error: '' }
    })
  }, [inTimes, outTimes, breakMins])

  const totalNet = useMemo(() => dayMinutes.reduce((s, d) => s + (d.valid ? d.net : 0), 0), [dayMinutes])
  const thresholdMin = Math.max(1, settings.overtimeThreshold) * 60
  const regular = Math.min(totalNet, thresholdMin)
  const overtime = Math.max(0, totalNet - thresholdMin)

  const summary = useMemo(() => {
    const lines = ['Timesheet Summary', '']
    DAYS.forEach((day, i) => {
      const d = dayMinutes[i]
      const label = d.valid ? `${fmtMinutes(d.net)} (${fmtMinutes(d.raw)} minus break)` : (d.error || '—')
      lines.push(`${day}: ${label}`)
    })
    lines.push('', `Total net hours: ${fmtMinutes(totalNet)}`)
    lines.push(`Regular hours (up to ${settings.overtimeThreshold}h): ${fmtMinutes(regular)}`)
    lines.push(`Overtime: ${fmtMinutes(overtime)}`)
    return lines.join('\n')
  }, [dayMinutes, totalNet, regular, overtime, settings.overtimeThreshold])

  const hasAny = dayMinutes.some((d) => d.valid)
  const hasInvalid = dayMinutes.some((d) => d.error)

  const handleDownload = useCallback(() => {
    if (!hasAny) {
      toast.error('Enter at least one valid clock-in/out pair first.')
      return
    }
    if (hasInvalid) {
      toast.error('Fix the invalid day entries before downloading.')
      return
    }
    downloadBlob(summary, safeFilename('timesheet-summary.txt'), 'text/plain')
  }, [hasAny, hasInvalid, summary])

  const handleCopy = useCallback(() => {
    if (!hasAny) {
      toast.error('Enter at least one valid clock-in/out pair first.')
      return
    }
    if (hasInvalid) {
      toast.error('Fix the invalid day entries before copying.')
      return
    }
    copyWithFeedback(summary)
  }, [hasAny, hasInvalid, summary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your times never leave this device." />
      <div className="flex flex-wrap items-center gap-2">
        <Timer className="h-5 w-5 text-muted-foreground" />
        <h1 className="text-lg font-semibold">Timesheet Calculator</h1>
        <Badge variant="secondary">Overtime after {settings.overtimeThreshold}h</Badge>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {DAYS.map((day, i) => (
          <Card key={day}>
            <CardContent className="space-y-2 p-3">
              <Label className="text-sm font-medium">{day}</Label>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor={`in-${i}`} className="text-xs text-muted-foreground">Clock in</Label>
                  <Input
                    id={`in-${i}`}
                    type="time"
                    className="min-h-11"
                    value={inTimes[i]}
                    onChange={(e) => setAt(inTimes, i, e.target.value, setInTimes)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`out-${i}`} className="text-xs text-muted-foreground">Clock out</Label>
                  <Input
                    id={`out-${i}`}
                    type="time"
                    className="min-h-11"
                    value={outTimes[i]}
                    onChange={(e) => setAt(outTimes, i, e.target.value, setOutTimes)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`break-${i}`} className="text-xs text-muted-foreground">Unpaid break (min)</Label>
                <Input
                  id={`break-${i}`}
                  type="number"
                  min="0"
                  step="5"
                  placeholder="0"
                  className="min-h-11"
                  value={breakMins[i]}
                  onChange={(e) => setAt(breakMins, i, e.target.value, setBreakMins)}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {dayMinutes[i].valid ? fmtMinutes(dayMinutes[i].net) : (dayMinutes[i].error || 'Not set')}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Separator />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border bg-background p-3 text-center">
          <p className="text-xs text-muted-foreground">Total net</p>
          <p className="text-2xl font-bold">{fmtMinutes(totalNet)}</p>
        </div>
        <div className="rounded-lg border bg-background p-3 text-center">
          <p className="text-xs text-muted-foreground">Regular</p>
          <p className="text-2xl font-bold text-green-600">{fmtMinutes(regular)}</p>
        </div>
        <div className="rounded-lg border bg-background p-3 text-center">
          <p className="text-xs text-muted-foreground">Overtime</p>
          <p className="text-2xl font-bold text-orange-600">{fmtMinutes(overtime)}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} variant="outline" className="min-h-11 flex-1">Copy summary</Button>
        <Button onClick={handleDownload} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download .txt
        </Button>
      </div>
    </div>
  )
}
