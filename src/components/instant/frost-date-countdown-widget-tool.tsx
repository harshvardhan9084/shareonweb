'use client'

// Frost Countdown — estimates last spring frost and first fall frost dates from
// a zip code or region using an embedded climate dataset. Displays a live
// countdown to the next frost event and safe planting windows for common crops.
// Everything runs on this device with plain browser APIs.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { region: 'us-average' }

const REGIONS = [
  { id: 'us-average', name: 'US-wide average', lastFrost: 120, firstFrost: 290 },
  { id: 'northeast', name: 'Northeast', lastFrost: 112, firstFrost: 295 },
  { id: 'southeast', name: 'Southeast', lastFrost: 60, firstFrost: 320 },
  { id: 'midwest', name: 'Midwest', lastFrost: 118, firstFrost: 288 },
  { id: 'southwest', name: 'Southwest', lastFrost: 55, firstFrost: 325 },
  { id: 'pacific-northwest', name: 'Pacific Northwest', lastFrost: 85, firstFrost: 305 },
  { id: 'rocky-mountain', name: 'Rocky Mountain', lastFrost: 130, firstFrost: 275 },
  { id: 'california', name: 'California', lastFrost: 35, firstFrost: 335 },
]

const ZIP_CLIMATE: Record<string, { lastFrost: number; firstFrost: number }> = {
  '10001': { lastFrost: 108, firstFrost: 298 }, // NYC
  '90001': { lastFrost: 20, firstFrost: 345 }, // LA
  '60601': { lastFrost: 115, firstFrost: 290 }, // Chicago
  '77001': { lastFrost: 55, firstFrost: 325 }, // Houston
  '85001': { lastFrost: 40, firstFrost: 330 }, // Phoenix
  '98101': { lastFrost: 80, firstFrost: 310 }, // Seattle
  '02108': { lastFrost: 110, firstFrost: 295 }, // Boston
  '30301': { lastFrost: 65, firstFrost: 315 }, // Atlanta
  '75201': { lastFrost: 60, firstFrost: 320 }, // Dallas
  '80202': { lastFrost: 128, firstFrost: 278 }, // Denver
  '94102': { lastFrost: 30, firstFrost: 338 }, // SF
  '33101': { lastFrost: 25, firstFrost: 340 }, // Miami
  '20001': { lastFrost: 100, firstFrost: 300 }, // DC
  '37201': { lastFrost: 95, firstFrost: 302 }, // Nashville
  '46201': { lastFrost: 120, firstFrost: 285 }, // Indianapolis
  '48201': { lastFrost: 118, firstFrost: 287 }, // Detroit
  '55401': { lastFrost: 130, firstFrost: 275 }, // Minneapolis
  '63101': { lastFrost: 112, firstFrost: 292 }, // St Louis
  '19103': { lastFrost: 108, firstFrost: 296 }, // Philadelphia
  '21201': { lastFrost: 105, firstFrost: 297 }, // Baltimore
}

const CROPS = [
  { name: 'Tomato', daysToMaturity: 75, safeWindow: 'After last spring frost' },
  { name: 'Pepper', daysToMaturity: 80, safeWindow: 'After last spring frost' },
  { name: 'Lettuce', daysToMaturity: 45, safeWindow: 'Before first fall frost' },
  { name: 'Spinach', daysToMaturity: 40, safeWindow: 'Before first fall frost' },
  { name: 'Carrot', daysToMaturity: 70, safeWindow: 'Before first fall frost' },
  { name: 'Broccoli', daysToMaturity: 65, safeWindow: 'Before first fall frost' },
  { name: 'Squash', daysToMaturity: 60, safeWindow: 'After last spring frost' },
  { name: 'Beans', daysToMaturity: 55, safeWindow: 'After last spring frost' },
]

function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0)
  return Math.floor((date.getTime() - start.getTime()) / 86400000)
}

function fromDayOfYear(day: number, year: number): Date {
  return new Date(year, 0, day)
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function getFrostData(zip: string): { lastFrost: number; firstFrost: number } {
  const clean = zip.trim().slice(0, 5)
  return ZIP_CLIMATE[clean] ?? { lastFrost: 120, firstFrost: 290 }
}

function getRegionData(regionId: string) {
  return REGIONS.find((r) => r.id === regionId) ?? REGIONS[0]
}

export function FrostDateCountdownWidgetTool() {
  const [zip, setZip] = useState('')
  const [frostData, setFrostData] = useState({ lastFrost: 120, firstFrost: 290 })
  const [now, setNow] = useState(new Date())

  const [settings, set] = useToolSettings('frost-date-countdown-widget', DEFAULTS)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const applyZip = useCallback(() => {
    const clean = zip.trim().replace(/\D/g, '')
    if (!clean) {
      toast.error('Enter a zip code first.')
      return
    }
    const data = getFrostData(clean)
    setFrostData(data)
    toast.success('Frost dates updated for your zip.')
  }, [zip])

  const applyRegion = useCallback((regionId: string) => {
    set({ region: regionId })
    const data = getRegionData(regionId)
    setFrostData({ lastFrost: data.lastFrost, firstFrost: data.firstFrost })
  }, [set])

  const nextFrost = useMemo(() => {
    const year = now.getFullYear()
    const currentDay = dayOfYear(now)
    let nextDay = frostData.firstFrost
    let label = 'First Fall Frost'
    if (currentDay >= frostData.firstFrost) {
      nextDay = frostData.lastFrost + 365
      label = 'Last Spring Frost'
    } else if (currentDay >= frostData.lastFrost) {
      nextDay = frostData.firstFrost
      label = 'First Fall Frost'
    } else {
      nextDay = frostData.lastFrost
      label = 'Last Spring Frost'
    }
    const target = fromDayOfYear(nextDay, year)
    const diff = target.getTime() - now.getTime()
    const days = Math.max(0, Math.ceil(diff / 86400000))
    const hours = Math.floor((diff % 86400000) / 3600000)
    const minutes = Math.floor((diff % 3600000) / 60000)
    const seconds = Math.floor((diff % 60000) / 1000)
    return { label, days, hours, minutes, seconds, target }
  }, [now, frostData])

  const plantingWindows = useMemo(() => {
    const year = now.getFullYear()
    const lastFrostDate = fromDayOfYear(frostData.lastFrost, year)
    const firstFrostDate = fromDayOfYear(frostData.firstFrost, year)
    return CROPS.map((crop) => {
      const windowEnd = new Date(firstFrostDate)
      windowEnd.setDate(windowEnd.getDate() - crop.daysToMaturity)
      const windowStart = new Date(lastFrostDate)
      windowStart.setDate(windowStart.getDate() + 7)
      return {
        ...crop,
        windowStart: formatDate(windowStart),
        windowEnd: formatDate(windowEnd),
      }
    })
  }, [frostData, now])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Frost calculations and countdowns happen entirely in this tab." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="zip-input">Zip code</Label>
          <div className="flex gap-2">
            <Input
              id="zip-input"
              inputMode="numeric"
              placeholder="e.g. 10001"
              value={zip}
              onChange={(e) => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))}
              className="min-h-11"
            />
            <Button onClick={applyZip} className="min-h-11 shrink-0">
              Look up
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="region-select">Or pick a region</Label>
          <Select value={settings.region} onValueChange={applyRegion}>
            <SelectTrigger id="region-select" className="min-h-11 w-full">
              <span>{getRegionData(settings.region).name}</span>
            </SelectTrigger>
            <SelectContent>
              {REGIONS.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Last spring frost</p>
              <p className="text-2xl font-semibold">{formatDate(fromDayOfYear(frostData.lastFrost, now.getFullYear()))}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">First fall frost</p>
              <p className="text-2xl font-semibold">{formatDate(fromDayOfYear(frostData.firstFrost, now.getFullYear()))}</p>
            </div>
          </div>

          <Separator />

          <div className="text-center">
            <p className="text-sm text-muted-foreground">Next frost event — {nextFrost.label}</p>
            <p className="text-3xl font-bold tracking-tight">
              {nextFrost.days}d {nextFrost.hours}h {nextFrost.minutes}m {nextFrost.seconds}s
            </p>
            <Badge variant="outline" className="mt-2">
              {formatDate(nextFrost.target)}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-2 text-lg font-semibold">Safe planting windows</h2>
        <ScrollArea className="h-64 rounded-md border">
          <div className="space-y-2 p-4">
            {plantingWindows.map((crop) => (
              <div key={crop.name} className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2">
                <div>
                  <p className="font-medium">{crop.name}</p>
                  <p className="text-xs text-muted-foreground">{crop.safeWindow}</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {crop.windowStart} – {crop.windowEnd}
                </p>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
