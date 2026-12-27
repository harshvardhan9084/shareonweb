'use client'

// Sleep Training Schedule Builder — builds an age-appropriate sleep schedule
// with wake windows, nap times, and a three-day rhythm. All logic runs on-device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  ageMonths: 6,
  bedtime: '19:30',
  wakeTime: '07:00',
  nap1Duration: 90,
  nap2Duration: 90,
  nap3Duration: 45,
}

function parseTime(t: string): { h: number; m: number } {
  const [h, m] = t.split(':').map(Number)
  return { h: h || 0, m: m || 0 }
}

function minutesToTime(total: number): string {
  const h = Math.floor(total / 60) % 24
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function getWakeWindows(ageMonths: number): { awake: number; naps: number } {
  if (ageMonths < 2) return { awake: 60, naps: 4 }
  if (ageMonths < 4) return { awake: 75, naps: 4 }
  if (ageMonths < 6) return { awake: 90, naps: 3 }
  if (ageMonths < 9) return { awake: 120, naps: 2 }
  if (ageMonths < 12) return { awake: 150, naps: 2 }
  if (ageMonths < 18) return { awake: 180, naps: 1 }
  return { awake: 240, naps: 1 }
}

function buildSchedule(ageMonths: number, bedtime: string, wakeTime: string, napDurs: number[]) {
  const ww = getWakeWindows(ageMonths)
  const bed = parseTime(bedtime)
  const wake = parseTime(wakeTime)
  const totalDay = (bed.h * 60 + bed.m - (wake.h * 60 + wake.m) + 24 * 60) % (24 * 60)
  const napCount = Math.min(ww.naps, napDurs.length)
  const totalNap = napDurs.slice(0, napCount).reduce((a, b) => a + b, 0)
  const awakeTime = totalDay - totalNap
  const perWindow = awakeTime / (napCount + 1)

  const events: { time: string; label: string; type: 'wake' | 'nap' | 'bed' }[] = []
  let cursor = wake.h * 60 + wake.m
  events.push({ time: minutesToTime(cursor), label: 'Wake up', type: 'wake' })

  for (let i = 0; i < napCount; i++) {
    cursor += perWindow
    events.push({ time: minutesToTime(cursor), label: `Nap ${i + 1}`, type: 'nap' })
    cursor += napDurs[i]
    events.push({ time: minutesToTime(cursor), label: `Wake from nap ${i + 1}`, type: 'wake' })
  }

  cursor += perWindow
  events.push({ time: minutesToTime(cursor), label: 'Bedtime', type: 'bed' })

  const dayDuration = (cursor - (wake.h * 60 + wake.m) + 24 * 60) % (24 * 60)
  const overnight = 24 * 60 - dayDuration

  return { events, ww, napCount, totalNap, awakeTime, overnight }
}

function scheduleToText(sched: ReturnType<typeof buildSchedule>, ageMonths: number, bedtime: string, wakeTime: string, napDurs: number[]) {
  const lines = [
    'Sleep Training Schedule',
    `Age: ${ageMonths} month${ageMonths === 1 ? '' : 's'} | Bedtime: ${bedtime} | Wake: ${wakeTime}`,
    '',
    `Wake window: ${sched.ww.awake} min | Naps: ${sched.napCount} | Total nap time: ${sched.totalNap} min`,
    `Daytime: ${sched.awakeTime} min awake | Overnight: ${Math.round(sched.overnight / 60)}h ${sched.overnight % 60}m`,
    '',
  ]
  sched.events.forEach((e) => lines.push(`${e.time} — ${e.label}`))
  lines.push('', 'Day 2 and Day 3: repeat the same rhythm, adjusting for actual wake times.')
  return lines.join('\n')
}

export function SleepTrainScheduleBuilderTool() {
  const [settings, set] = useToolSettings('sleep-train-schedule-builder', DEFAULTS)

  const napDurs = [settings.nap1Duration, settings.nap2Duration, settings.nap3Duration]
  const sched = useMemo(() => buildSchedule(settings.ageMonths, settings.bedtime, settings.wakeTime, napDurs), [settings.ageMonths, settings.bedtime, settings.wakeTime, settings.nap1Duration, settings.nap2Duration, settings.nap3Duration])

  const handleCopy = useCallback(async () => {
    const ok = await copyWithFeedback(scheduleToText(sched, settings.ageMonths, settings.bedtime, settings.wakeTime, napDurs))
    if (!ok) toast.error('Could not copy schedule.')
  }, [sched, settings, napDurs])

  const handleDownload = useCallback(() => {
    const blob = new Blob([scheduleToText(sched, settings.ageMonths, settings.bedtime, settings.wakeTime, napDurs)], { type: 'text/plain' })
    downloadBlob(blob, 'sleep-schedule.txt')
  }, [sched, settings, napDurs])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="age">Baby age (months)</Label>
          <Input id="age" type="number" min={0} max={24} value={settings.ageMonths} onChange={(e) => set({ ageMonths: Math.max(0, Math.min(24, Number(e.target.value) || 0)) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bedtime">Desired bedtime</Label>
          <Input id="bedtime" type="time" value={settings.bedtime} onChange={(e) => set({ bedtime: e.target.value || '19:30' })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="wake">Actual wake time</Label>
          <Input id="wake" type="time" value={settings.wakeTime} onChange={(e) => set({ wakeTime: e.target.value || '07:00' })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="nap1">Nap 1 duration (min)</Label>
          <Input id="nap1" type="number" min={10} max={240} value={settings.nap1Duration} onChange={(e) => set({ nap1Duration: Math.max(10, Math.min(240, Number(e.target.value) || 90)) })} className="min-h-11" />
        </div>
        {sched.napCount >= 2 && (
          <div className="space-y-2">
            <Label htmlFor="nap2">Nap 2 duration (min)</Label>
            <Input id="nap2" type="number" min={10} max={240} value={settings.nap2Duration} onChange={(e) => set({ nap2Duration: Math.max(10, Math.min(240, Number(e.target.value) || 90)) })} className="min-h-11" />
          </div>
        )}
        {sched.napCount >= 3 && (
          <div className="space-y-2">
            <Label htmlFor="nap3">Nap 3 duration (min)</Label>
            <Input id="nap3" type="number" min={10} max={180} value={settings.nap3Duration} onChange={(e) => set({ nap3Duration: Math.max(10, Math.min(180, Number(e.target.value) || 45)) })} className="min-h-11" />
          </div>
        )}
      </div>

      <div className="rounded-lg border bg-background p-4">
        <h3 className="mb-3 text-sm font-semibold">Daily rhythm</h3>
        <div className="space-y-2">
          {sched.events.map((e, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <span className="font-mono text-muted-foreground">{e.time}</span>
              <span className={e.type === 'bed' ? 'font-semibold' : ''}>{e.label}</span>
              {e.type === 'nap' && <span className="text-muted-foreground">({napDurs[Math.min(i - 1, napDurs.length - 1)]} min)</span>}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Wake window: {sched.ww.awake} min | Daytime awake: {sched.awakeTime} min | Overnight: {Math.round(sched.overnight / 60)}h {sched.overnight % 60}m
        </p>
        <p className="mt-1 text-xs text-muted-foreground">Day 2 and Day 3: repeat the same rhythm, adjusting for actual wake times.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy schedule</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">Download .txt</Button>
      </div>
    </div>
  )
}
