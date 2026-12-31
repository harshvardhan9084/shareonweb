'use client'

// Table Turnover Simulator — estimates hourly covers from table count, dining
// duration, party-size mix, and reservation holds. Pure client-side math.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  tables: 20,
  diningMinutes: 60,
  openHour: 11,
  closeHour: 22,
  lunchStart: 11,
  lunchEnd: 14,
  dinnerStart: 17,
  dinnerEnd: 21,
  party1: 30,
  party2: 40,
  party3: 20,
  party4: 10,
  holds: false,
  holdCount: 2,
  holdHours: 2,
}

export function TableTurnoverSimulatorTool() {
  const [settings, set] = useToolSettings('table-turnover-simulator', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const partyMix = useMemo(() => {
    const total = settings.party1 + settings.party2 + settings.party3 + settings.party4
    if (total <= 0) {
      return { 1: 0.25, 2: 0.25, 3: 0.25, 4: 0.25 }
    }
    return {
      1: settings.party1 / total,
      2: settings.party2 / total,
      3: settings.party3 / total,
      4: settings.party4 / total,
    }
  }, [settings.party1, settings.party2, settings.party3, settings.party4])

  const avgPartySize = useMemo(() => {
    return (
      partyMix[1] * 1 + partyMix[2] * 2 + partyMix[3] * 3 + partyMix[4] * 4
    )
  }, [partyMix])

  const computeShift = useCallback(
    (start: number, end: number) => {
      const hours = Math.max(0, end - start)
      const turnsPerHour = 60 / Math.max(30, settings.diningMinutes)
      const effectiveTables = settings.holds
        ? Math.max(0, settings.tables - settings.holdCount)
        : settings.tables
      const baseCovers = effectiveTables * turnsPerHour * avgPartySize * Math.max(1, hours)
      return { hours, baseCovers, effectiveTables, turnsPerHour }
    },
    [settings.tables, settings.diningMinutes, settings.holds, settings.holdCount, avgPartySize]
  )

  const lunch = computeShift(settings.lunchStart, settings.lunchEnd)
  const dinner = computeShift(settings.dinnerStart, settings.dinnerEnd)

  const hourlyData = useMemo(() => {
    const data: { hour: number; covers: number; utilization: number }[] = []
    const turnsPerHour = 60 / Math.max(30, settings.diningMinutes)
    const effectiveTables = settings.holds
      ? Math.max(0, settings.tables - settings.holdCount)
      : settings.tables
    const maxCovers = Math.max(1, settings.tables * turnsPerHour * 4)
    const open = Math.min(settings.openHour, settings.closeHour)
    const close = Math.max(settings.openHour, settings.closeHour)
    for (let h = open; h < close; h++) {
      const isLunch = h >= settings.lunchStart && h < settings.lunchEnd
      const isDinner = h >= settings.dinnerStart && h < settings.dinnerEnd
      const rushFactor = isLunch || isDinner ? 1 : 0.5
      const covers = effectiveTables * turnsPerHour * avgPartySize * rushFactor
      const utilization = Math.min(1, covers / Math.max(1, maxCovers * rushFactor))
      data.push({ hour: h, covers: Math.round(covers), utilization })
    }
    return data
  }, [
    settings.openHour,
    settings.closeHour,
    settings.lunchStart,
    settings.lunchEnd,
    settings.dinnerStart,
    settings.dinnerEnd,
    settings.tables,
    settings.diningMinutes,
    settings.holds,
    settings.holdCount,
    avgPartySize,
  ])

  const totalCovers = hourlyData.reduce((sum, d) => sum + d.covers, 0)
  const maxCovers = Math.max(...hourlyData.map((d) => d.covers), 1)

  const copySummary = useCallback(() => {
    if (settings.tables <= 0) {
      toast.error('Enter at least one table.')
      return
    }
    const lines = [
      'Table Turnover Summary',
      `Tables: ${settings.tables}`,
      `Avg dining: ${settings.diningMinutes} min`,
      `Avg party size: ${avgPartySize.toFixed(2)}`,
      `Reservation holds: ${settings.holds ? settings.holdCount + ' for ' + settings.holdHours + 'h' : 'off'}`,
      '',
      'Hour | Covers | Utilization',
      ...hourlyData.map((d) => `${d.hour}:00 | ${d.covers} | ${Math.round(d.utilization * 100)}%`),
      '',
      `Total covers: ${totalCovers}`,
    ]
    void copyWithFeedback(lines.join('\n')).then((ok) => {
      setCopied(ok)
      if (ok) toast.success('Summary copied')
    })
  }, [settings, hourlyData, totalCovers, avgPartySize])

  const setSlider = (key: string, value: number[]) => set({ [key]: value[0] })

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All estimates are calculated in this tab. Nothing is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Restaurant Basics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tables">Number of tables</Label>
              <Input
                id="tables"
                type="number"
                min={1}
                value={settings.tables}
                onChange={(e) => set({ tables: Math.max(1, Number(e.target.value) || 1) })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dining">Average dining time (minutes)</Label>
              <Input
                id="dining"
                type="number"
                min={30}
                step={5}
                value={settings.diningMinutes}
                onChange={(e) => set({ diningMinutes: Math.max(30, Number(e.target.value) || 60) })}
                className="min-h-11"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="openHour">Opens at</Label>
                <Select value={String(settings.openHour)} onValueChange={(v) => set({ openHour: Number(v) })}>
                  <SelectTrigger id="openHour" className="min-h-11">
                    {settings.openHour}:00
                  </SelectTrigger>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="closeHour">Closes at</Label>
                <Select value={String(settings.closeHour)} onValueChange={(v) => set({ closeHour: Number(v) })}>
                  <SelectTrigger id="closeHour" className="min-h-11">
                    {settings.closeHour}:00
                  </SelectTrigger>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Shift Windows</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="lunchStart">Lunch starts</Label>
                <Select value={String(settings.lunchStart)} onValueChange={(v) => set({ lunchStart: Number(v) })}>
                  <SelectTrigger id="lunchStart" className="min-h-11">
                    {settings.lunchStart}:00
                  </SelectTrigger>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lunchEnd">Lunch ends</Label>
                <Select value={String(settings.lunchEnd)} onValueChange={(v) => set({ lunchEnd: Number(v) })}>
                  <SelectTrigger id="lunchEnd" className="min-h-11">
                    {settings.lunchEnd}:00
                  </SelectTrigger>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dinnerStart">Dinner starts</Label>
                <Select value={String(settings.dinnerStart)} onValueChange={(v) => set({ dinnerStart: Number(v) })}>
                  <SelectTrigger id="dinnerStart" className="min-h-11">
                    {settings.dinnerStart}:00
                  </SelectTrigger>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dinnerEnd">Dinner ends</Label>
                <Select value={String(settings.dinnerEnd)} onValueChange={(v) => set({ dinnerEnd: Number(v) })}>
                  <SelectTrigger id="dinnerEnd" className="min-h-11">
                    {settings.dinnerEnd}:00
                  </SelectTrigger>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Party Size Mix</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {([
            ['party1', '1 guest'],
            ['party2', '2 guests'],
            ['party3', '3 guests'],
            ['party4', '4+ guests'],
          ] as const).map(([key, label]) => (
            <div key={key} className="space-y-2">
              <div className="flex justify-between text-sm">
                <Label>{label}</Label>
                <span className="text-muted-foreground">{settings[key]}%</span>
              </div>
              <Slider
                value={[settings[key]]}
                min={0}
                max={100}
                step={5}
                onValueChange={(v) => setSlider(key, v)}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Reservation Holds</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="holds">Block tables for reservations</Label>
              <p className="text-sm text-muted-foreground">
                Reduces the table pool during peak hours.
              </p>
            </div>
            <Switch
              id="holds"
              checked={settings.holds}
              onCheckedChange={(v) => set({ holds: v })}
            />
          </div>
          {settings.holds && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="holdCount">Tables held</Label>
                <Input
                  id="holdCount"
                  type="number"
                  min={0}
                  max={settings.tables}
                  value={settings.holdCount}
                  onChange={(e) => set({ holdCount: Math.max(0, Math.min(settings.tables, Number(e.target.value) || 0)) })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="holdHours">Hold duration (hours)</Label>
                <Input
                  id="holdHours"
                  type="number"
                  min={1}
                  max={8}
                  value={settings.holdHours}
                  onChange={(e) => set({ holdHours: Math.max(1, Number(e.target.value) || 2) })}
                  className="min-h-11"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Projected Covers by Hour</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex h-40 items-end gap-1">
            {hourlyData.map((d) => (
              <div
                key={d.hour}
                className="flex flex-1 flex-col items-center gap-1"
                title={`${d.hour}:00 — ${d.covers} covers (${Math.round(d.utilization * 100)}%)`}
              >
                <div
                  className="w-full rounded-t bg-primary transition-all"
                  style={{
                    height: `${Math.max(4, (d.covers / maxCovers) * 100)}%`,
                    opacity: 0.4 + d.utilization * 0.6,
                  }}
                />
                <span className="text-[10px] text-muted-foreground">{d.hour}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Lunch total</p>
              <p className="text-2xl font-bold">{Math.round(lunch.baseCovers)}</p>
              <p className="text-xs text-muted-foreground">covers</p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Dinner total</p>
              <p className="text-2xl font-bold">{Math.round(dinner.baseCovers)}</p>
              <p className="text-xs text-muted-foreground">covers</p>
            </div>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <p className="text-sm text-muted-foreground">Full-day total</p>
            <p className="text-3xl font-bold">{totalCovers}</p>
            <p className="text-xs text-muted-foreground">covers</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Utilization Heatmap</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
            {hourlyData.map((d) => (
              <div
                key={d.hour}
                className="flex flex-col items-center gap-1 rounded-md border p-2"
                style={{
                  backgroundColor: `rgba(59, 130, 246, ${0.15 + d.utilization * 0.85})`,
                }}
              >
                <span className="text-xs font-medium">{d.hour}:00</span>
                <Badge variant="secondary" className="text-[10px]">
                  {d.covers}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={copySummary} className="min-h-11 flex-1">
          {copied ? 'Copied!' : 'Copy Summary'}
        </Button>
      </div>
    </div>
  )
}
