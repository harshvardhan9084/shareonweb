'use client'

// Hike Sunset Planner — calculates daylight remaining and whether you'll finish
// before dark using a built-in solar position algorithm. All on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { trailLength: '8', pace: '3', startTime: '07:00', date: '2025-01-01' }

function calcSunset(date: Date): number {
  // NOAA solar position algorithm (simplified)
  const day = date.getDate()
  const month = date.getMonth() + 1
  const year = date.getFullYear()
  const N = Math.floor(275 * month / 9) - 2 * Math.floor((month + 9) / 12) + day - 30
  const lngHour = 0 / 15
  const t = N + ((18 - lngHour) / 24)
  const M = (0.9856 * t) - 3.289
  const L = M + (1.916 * Math.sin(M * Math.PI / 180)) + (0.020 * Math.sin(2 * M * Math.PI / 180)) + 282.634
  let RA = Math.atan(0.91764 * Math.tan(L * Math.PI / 180)) * 180 / Math.PI
  const Lquadrant = Math.floor(L / 90) * 90
  const RAquadrant = Math.floor(RA / 90) * 90
  RA = RA + (Lquadrant - RAquadrant)
  RA /= 15
  const sinDec = 0.39782 * Math.sin(L * Math.PI / 180)
  const cosDec = Math.cos(Math.asin(sinDec))
  const cosH = (Math.cos(90.833 * Math.PI / 180) - (sinDec * Math.sin(0 * Math.PI / 180))) / (cosDec * Math.cos(0 * Math.PI / 180))
  let H = Math.acos(cosH) * 180 / Math.PI
  H = 360 - H
  H /= 15
  const T = H + RA - (0.06571 * t) - 6.622
  let UT = T - lngHour
  UT = ((UT % 24) + 24) % 24
  return UT * 60
}

function parseTime(s: string): number {
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}

function fmtHM(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = Math.round(mins % 60)
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
}

export function HikeSunsetPlannerTool() {
  const [settings, set] = useToolSettings('hike-sunset-planner', DEFAULTS)
  const [result, setResult] = useState<null | { sunset: number; milesBeforeDark: number; margin: number; headlamp: boolean; turnaround: number; totalHikeMins: number; daylightMins: number }>(null)

  const run = useCallback(() => {
    const trail = parseFloat(settings.trailLength)
    const pace = parseFloat(settings.pace)
    if (!trail || trail <= 0 || !Number.isFinite(trail)) {
      toast.error('Enter a valid trail length greater than 0.')
      return
    }
    if (!pace || pace <= 0 || !Number.isFinite(pace)) {
      toast.error('Enter a valid pace greater than 0 mph.')
      return
    }
    if (trail > 10000 || pace > 100) {
      toast.error('Trail length or pace seems unrealistically large.')
      return
    }
    const start = parseTime(settings.startTime)
    const date = new Date(settings.date + 'T12:00:00')
    if (Number.isNaN(date.getTime())) {
      toast.error('Enter a valid date.')
      return
    }
    const sunset = calcSunset(date)
    const totalHikeMins = (trail / pace) * 60
    const daylightMins = sunset - start
    const milesBeforeDark = Math.max(0, (daylightMins / 60) * pace)
    const margin = daylightMins - totalHikeMins
    const headlamp = margin < 0 || start >= sunset
    const turnaround = headlamp ? Math.max(start, sunset - (totalHikeMins / 2)) : start + totalHikeMins
    setResult({ sunset, milesBeforeDark, margin, headlamp, turnaround, totalHikeMins, daylightMins })
  }, [settings])

  const daylightPct = result ? Math.min(100, Math.max(0, (result.daylightMins / Math.max(result.totalHikeMins, 1)) * 100)) : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — no network, no server." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="trail">Trail length (miles)</Label>
          <Input id="trail" type="number" min="0.1" step="0.1" value={settings.trailLength} onChange={(e) => set({ trailLength: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pace">Pace (mph)</Label>
          <Input id="pace" type="number" min="0.1" step="0.1" value={settings.pace} onChange={(e) => set({ pace: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="start">Start time</Label>
          <Input id="start" type="time" value={settings.startTime} onChange={(e) => set({ startTime: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" value={settings.date} onChange={(e) => set({ date: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
      {result && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div>Sunset: <strong>{fmtHM(result.sunset)}</strong></div>
            <div>Miles before dark: <strong>{result.milesBeforeDark.toFixed(1)}</strong></div>
            <div>Margin: <strong className={result.margin < 0 ? 'text-red-500' : 'text-green-600'}>{result.margin >= 0 ? '+' : ''}{result.margin.toFixed(0)} min</strong></div>
            <div>Headlamp: <strong className={result.headlamp ? 'text-red-500' : 'text-green-600'}>{result.headlamp ? 'Needed' : 'Not needed'}</strong></div>
            <div>Turnaround: <strong>{fmtHM(result.turnaround)}</strong></div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Daylight</span>
              <span>{fmtHM(result.daylightMins)}</span>
            </div>
            <Progress value={daylightPct} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Hike duration</span>
              <span>{fmtHM(result.totalHikeMins)}</span>
            </div>
          </div>
          {result.headlamp && (
            <p className="text-sm text-red-600">You will need a headlamp — you'll be hiking in the dark.</p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`Sunset ${fmtHM(result.sunset)}, miles before dark ${result.milesBeforeDark.toFixed(1)}, margin ${result.margin.toFixed(0)} min, headlamp ${result.headlamp ? 'yes' : 'no'}`)}>Copy summary</Button>
          </div>
        </div>
      )}
    </div>
  )
}