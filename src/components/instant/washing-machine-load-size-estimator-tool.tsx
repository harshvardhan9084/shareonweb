'use client'

// Washer Load Size Checker — estimates whether a pile of laundry fits a washing
// machine without overloading. All math runs in the browser on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  capacityPreset: 'custom',
  customCapacity: '4.5',
  itemCount: '20',
  avgItemVolume: '0.08',
}

const PRESETS = [
  { value: '2.0', label: 'Compact (2.0 cu ft)' },
  { value: '3.0', label: 'Standard (3.0 cu ft)' },
  { value: '4.5', label: 'Large (4.5 cu ft)' },
  { value: '5.5', label: 'Extra Large (5.5 cu ft)' },
  { value: '6.5', label: 'Jumbo (6.5 cu ft)' },
]

const CUBIC_FEET_TO_LITERS = 28.3168

export function WashingMachineLoadSizeEstimatorTool() {
  const [settings, set] = useToolSettings('washing-machine-load-size-estimator', DEFAULTS)
  const [log, setLog] = useState<{ time: string; ratio: number; water: string; items: number }[]>([])

  const capacityCuFt = useMemo(() => {
    if (settings.capacityPreset !== 'custom') return parseFloat(settings.capacityPreset)
    const v = parseFloat(settings.customCapacity)
    return isNaN(v) || v <= 0 ? 0 : v
  }, [settings.capacityPreset, settings.customCapacity])

  const itemCount = useMemo(() => {
    const v = parseInt(settings.itemCount, 10)
    return isNaN(v) || v < 0 ? 0 : v
  }, [settings.itemCount])

  const avgItemVolume = useMemo(() => {
    const v = parseFloat(settings.avgItemVolume)
    return isNaN(v) || v <= 0 ? 0 : v
  }, [settings.avgItemVolume])

  const capacityLiters = capacityCuFt * CUBIC_FEET_TO_LITERS
  const loadVolume = itemCount * avgItemVolume
  const fillRatio = capacityLiters > 0 ? loadVolume / capacityLiters : 0

  const status = fillRatio === 0 ? 'empty' : fillRatio < 0.6 ? 'low' : fillRatio > 0.9 ? 'high' : 'good'
  const waterLevel = fillRatio < 0.6 ? 'Shallow' : 'Deep'

  const run = useCallback(() => {
    if (capacityCuFt <= 0) {
      toast.error('Enter a valid drum capacity.')
      return
    }
    if (itemCount <= 0) {
      toast.error('Enter at least 1 item.')
      return
    }
    if (avgItemVolume <= 0) {
      toast.error('Enter an average item volume.')
      return
    }
    const ratioPct = Math.round(fillRatio * 100)
    const now = new Date()
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const entry = { time: timeStr, ratio: ratioPct, water: waterLevel, items: itemCount }
    setLog((prev) => [entry, ...prev].slice(0, 10))
    if (fillRatio < 0.6) {
      toast.info(`Fill ratio ${ratioPct}% — that's a small load. Consider waiting for more items.`)
    } else if (fillRatio > 0.9) {
      toast.warning(`Fill ratio ${ratioPct}% — risky! Remove some items.`)
    } else {
      toast.success(`Fill ratio ${ratioPct}% — looks good.`)
    }
  }, [capacityCuFt, itemCount, avgItemVolume, fillRatio, waterLevel])

  const exportLog = useCallback(() => {
    if (log.length === 0) {
      toast.error('No loads logged yet.')
      return
    }
    const lines = log.map((l) => `${l.time}, ${l.ratio}%, ${l.water}, ${l.items} items`)
    const blob = new Blob([['Time, Fill %, Water Level, Items\n', ...lines].join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'washer-load-log.csv'
    a.click()
    URL.revokeObjectURL(url)
  }, [log])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="capacity-preset">Drum capacity</Label>
          <Select value={settings.capacityPreset} onValueChange={(v) => set({ capacityPreset: v })}>
            <SelectTrigger id="capacity-preset" className="min-h-11 w-full">
              <SelectValue placeholder="Select preset" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
              ))}
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.capacityPreset === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="custom-capacity">Custom capacity (cu ft)</Label>
            <Input
              id="custom-capacity"
              type="number"
              min="0.5"
              step="0.1"
              value={settings.customCapacity}
              onChange={(e) => set({ customCapacity: e.target.value })}
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="item-count">Number of items</Label>
          <Input
            id="item-count"
            type="number"
            min="0"
            step="1"
            value={settings.itemCount}
            onChange={(e) => set({ itemCount: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="avg-volume">Avg item volume (liters)</Label>
          <Input
            id="avg-volume"
            type="number"
            min="0.01"
            step="0.01"
            value={settings.avgItemVolume}
            onChange={(e) => set({ avgItemVolume: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">
          Check Load
        </Button>
        <Button variant="outline" onClick={exportLog} className="min-h-11 flex-1">
          Export Log (CSV)
        </Button>
      </div>

      {fillRatio > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Fill ratio</span>
              <span className="text-2xl font-bold">{Math.round(fillRatio * 100)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all ${
                  status === 'low' ? 'bg-yellow-500' : status === 'high' ? 'bg-red-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(fillRatio * 100, 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant={status === 'high' ? 'destructive' : status === 'low' ? 'secondary' : 'default'}>
                {status === 'low' ? 'Wasteful — below 60%' : status === 'high' ? 'Risky — above 90%' : 'Good zone'}
              </Badge>
              <Badge variant="outline">Suggested water: {waterLevel}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Capacity: {capacityCuFt.toFixed(1)} cu ft ({capacityLiters.toFixed(0)} L) · Load volume:{' '}
              {loadVolume.toFixed(1)} L
            </p>
          </CardContent>
        </Card>
      )}

      {log.length > 0 && (
        <div className="space-y-2">
          <Separator />
          <h3 className="text-sm font-semibold">Load log</h3>
          <div className="space-y-1 text-sm">
            {log.map((entry, i) => (
              <div key={i} className="flex items-center justify-between rounded-md border px-3 py-2">
                <span>{entry.time}</span>
                <span>{entry.items} items</span>
                <span>{entry.ratio}%</span>
                <span>{entry.water}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
