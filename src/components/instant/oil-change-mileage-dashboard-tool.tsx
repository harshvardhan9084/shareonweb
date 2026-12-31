'use client'

// Oil Change Mileage Dashboard — logs odometer and last change mileage, calculates
// remaining miles until next oil change based on oil type and driving conditions,
// shows a progress ring and warning, and exports service history as CSV.
// All logic runs in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Alert } from '@/components/ui/alert'
import { DownloadAllButton, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  currentMiles: '',
  lastChangeMiles: '',
  oilType: 'conventional',
  drivingScore: 50,
  history: [] as { date: string; current: string; last: string; type: string; score: number; remaining: string }[],
}

const INTERVALS = { conventional: 3000, blend: 5000, synthetic: 7500 } as const

function remainingMiles(current: number, last: number, interval: number, score: number) {
  const factor = 1 + (score - 50) / 100
  const adjusted = Math.max(1000, Math.round(interval * factor))
  const milesSince = Math.max(0, current - last)
  return { remaining: Math.max(0, adjusted - milesSince), adjusted }
}

export function OilChangeMileageDashboardTool() {
  const [settings, set] = useToolSettings('oil-change-mileage-dashboard', DEFAULTS)
  const [exportBlobs, setExportBlobs] = useState<{ name: string; blob: Blob }[]>([])

  const currentNum = parseInt(settings.currentMiles, 10)
  const lastNum = parseInt(settings.lastChangeMiles, 10)
  const valid = !Number.isNaN(currentNum) && !Number.isNaN(lastNum) && currentNum >= lastNum && currentNum >= 0 && lastNum >= 0

  const result = useMemo(() => {
    if (!valid) return null
    return remainingMiles(currentNum, lastNum, INTERVALS[settings.oilType as keyof typeof INTERVALS], settings.drivingScore)
  }, [valid, currentNum, lastNum, settings.oilType, settings.drivingScore])

  const progress = result ? Math.min(100, Math.max(0, Math.round((1 - result.remaining / result.adjusted) * 100))) : 0
  const warn = result ? result.remaining < 500 : false

  const run = useCallback(() => {
    if (!valid) {
      toast.error('Enter valid odometer readings (current must be at least last change).')
      return
    }
    const entry = {
      date: new Date().toLocaleDateString(),
      current: settings.currentMiles,
      last: settings.lastChangeMiles,
      type: settings.oilType,
      score: settings.drivingScore,
      remaining: String(result!.remaining),
    }
    set({ history: [...settings.history, entry] })
    toast.success('Service log updated.')
  }, [valid, settings, result, set])

  const downloadCsv = useCallback(() => {
    if (settings.history.length === 0) {
      toast.error('No service history to export yet.')
      return
    }
    const rows = [
      ['Date', 'Current Miles', 'Last Change Miles', 'Oil Type', 'Driving Score', 'Remaining Miles'],
      ...settings.history.map((h) => [h.date, h.current, h.last, h.type, String(h.score), h.remaining]),
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    setExportBlobs([{ name: safeFilename('oil-change-history.csv'), blob }])
  }, [settings.history])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations and history stay in this browser tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current-miles">Current odometer (miles)</Label>
          <Input
            id="current-miles"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="e.g. 45200"
            value={settings.currentMiles}
            onChange={(e) => set({ currentMiles: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="last-change-miles">Last oil change (miles)</Label>
          <Input
            id="last-change-miles"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="e.g. 42000"
            value={settings.lastChangeMiles}
            onChange={(e) => set({ lastChangeMiles: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="oil-type-select">Oil type</Label>
        <Select value={settings.oilType} onValueChange={(v) => set({ oilType: v })}>
          <SelectTrigger id="oil-type-select" className="min-h-11">
            <span>{settings.oilType}</span>
          </SelectTrigger>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="driving-slider">Driving condition: {settings.drivingScore <= 33 ? 'Stop-and-go' : settings.drivingScore <= 66 ? 'Mixed' : 'Highway'}</Label>
        <Slider
          id="driving-slider"
          min={0}
          max={100}
          step={1}
          value={[settings.drivingScore]}
          onValueChange={(v) => set({ drivingScore: v[0] })}
          className="w-full"
        />
        <p className="text-sm text-muted-foreground">Left = stop-and-go, right = highway.</p>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Log &amp; Calculate
      </Button>

      {result && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="flex items-center gap-4">
            <div className="relative h-24 w-24 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="42" className="stroke-border" strokeWidth="10" fill="none" />
                <circle
                  cx="50" cy="50" r="42"
                  stroke={warn ? '#ef4444' : '#22c55e'}
                  strokeWidth="10" fill="none"
                  strokeDasharray={`${progress * 2.64} 264`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
                {progress}%
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-lg font-semibold">{result.remaining.toLocaleString()} miles remaining</p>
              <p className="text-sm text-muted-foreground">Adjusted interval: {result.adjusted.toLocaleString()} miles</p>
            </div>
          </div>
          {warn && (
            <Alert className="bg-red-500/10 text-red-600 border-red-500/30">
              ⚠️ Under 500 miles remain — schedule your oil change soon.
            </Alert>
          )}
        </div>
      )}

      <Button variant="outline" onClick={downloadCsv} className="min-h-11 w-full sm:w-auto">
        Export Service History CSV
      </Button>
      {exportBlobs.length > 0 && (
        <DownloadAllButton files={exportBlobs} archiveName="oil-change-history.zip" />
      )}
    </div>
  )
}
