'use client'

// Frost Zone Planner — calculates indoor seed-start and outdoor transplant windows
// for 20 common vegetables/herbs based on a last frost date. All logic runs
// on this device; no data leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { zip: '', lastFrost: '', plantIds: ['tomato', 'basil', 'lettuce'] }

const PLANTS = [
  { id: 'tomato', name: 'Tomato', indoor: -6, outdoor: 0 },
  { id: 'basil', name: 'Basil', indoor: -6, outdoor: 0 },
  { id: 'lettuce', name: 'Lettuce', indoor: -4, outdoor: -2 },
  { id: 'pepper', name: 'Pepper', indoor: -8, outdoor: 0 },
  { id: 'broccoli', name: 'Broccoli', indoor: -7, outdoor: -2 },
  { id: 'cabbage', name: 'Cabbage', indoor: -7, outdoor: -3 },
  { id: 'carrot', name: 'Carrot', indoor: -2, outdoor: -2 },
  { id: 'spinach', name: 'Spinach', indoor: -4, outdoor: -3 },
  { id: 'kale', name: 'Kale', indoor: -6, outdoor: -4 },
  { id: 'zucchini', name: 'Zucchini', indoor: -4, outdoor: 0 },
  { id: 'cucumber', name: 'Cucumber', indoor: -4, outdoor: 0 },
  { id: 'pumpkin', name: 'Pumpkin', indoor: -3, outdoor: 0 },
  { id: 'onion', name: 'Onion', indoor: -8, outdoor: -4 },
  { id: 'garlic', name: 'Garlic', indoor: -10, outdoor: -6 },
  { id: 'radish', name: 'Radish', indoor: -1, outdoor: -1 },
  { id: 'beans', name: 'Beans', indoor: -3, outdoor: 0 },
  { id: 'peas', name: 'Peas', indoor: -4, outdoor: -4 },
  { id: 'celery', name: 'Celery', indoor: -10, outdoor: -2 },
  { id: 'cauliflower', name: 'Cauliflower', indoor: -7, outdoor: -2 },
  { id: 'dill', name: 'Dill', indoor: -4, outdoor: -2 },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function addWeeks(date: Date, weeks: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + weeks * 7)
  return d
}

function monthIndex(date: Date): number {
  return date.getMonth()
}

function formatYMD(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function GardenFrostShrubZoneTool() {
  const [settings, set] = useToolSettings('garden-frost-shrub-zone', DEFAULTS)
  const [manualDate, setManualDate] = useState('')

  const lastFrostDate = useMemo(() => {
    if (settings.lastFrost) return new Date(settings.lastFrost + 'T12:00:00')
    if (manualDate) return new Date(manualDate + 'T12:00:00')
    return null
  }, [settings.lastFrost, manualDate])

  const togglePlant = useCallback((id: string) => {
    set({
      plantIds: settings.plantIds.includes(id)
        ? settings.plantIds.filter((p) => p !== id)
        : [...settings.plantIds, id],
    })
  }, [settings.plantIds, set])

  const schedule = useMemo(() => {
    if (!lastFrostDate) return []
    return PLANTS.filter((p) => settings.plantIds.includes(p.id)).map((p) => {
      const indoorStart = addWeeks(lastFrostDate, p.indoor)
      const outdoorStart = addWeeks(lastFrostDate, p.outdoor)
      return { ...p, indoorStart, outdoorStart }
    })
  }, [lastFrostDate, settings.plantIds])

  const downloadCSV = useCallback(() => {
    if (schedule.length === 0) {
      toast.error('Select at least one plant first.')
      return
    }
    const header = 'Plant,Indoor Start,Outdoor Start\n'
    const rows = schedule
      .map((s) => `${s.name},${formatYMD(s.indoorStart)},${formatYMD(s.outdoorStart)}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'frost-zone-schedule.csv')
  }, [schedule])

  const printView = useCallback(() => {
    if (schedule.length === 0) {
      toast.error('Select at least one plant first.')
      return
    }
    window.print()
  }, [schedule])

  const calendarMonths = useMemo(() => {
    if (!lastFrostDate) return []
    const frostMonth = monthIndex(lastFrostDate)
    return [frostMonth - 1, frostMonth, frostMonth + 1]
      .filter((m) => m >= 0 && m <= 11)
      .map((m) => MONTHS[m])
  }, [lastFrostDate])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your location and dates are processed in this tab and never leave your device." />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="zip">Zip / Postal Code</Label>
            <Input
              id="zip"
              value={settings.zip}
              onChange={(e) => set({ zip: e.target.value })}
              placeholder="e.g. 90210"
              className="min-h-11"
            />
            <p className="text-xs text-muted-foreground">Or enter your last frost date directly below.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="frost-date">Last Frost Date</Label>
            <Input
              id="frost-date"
              type="date"
              value={settings.lastFrost || manualDate}
              onChange={(e) => {
                set({ lastFrost: e.target.value })
                setManualDate(e.target.value)
              }}
              className="min-h-11"
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <Label>Select Plants</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {PLANTS.map((p) => (
            <label key={p.id} className="flex items-center gap-2 rounded-md border border-border p-2 min-h-11 cursor-pointer">
              <Checkbox
                checked={settings.plantIds.includes(p.id)}
                onCheckedChange={() => togglePlant(p.id)}
              />
              <span className="text-sm">{p.name}</span>
            </label>
          ))}
        </div>
      </div>

      {lastFrostDate && schedule.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadCSV} className="min-h-11">Download CSV</Button>
            <Button variant="outline" onClick={printView} className="min-h-11">Print Calendar</Button>
          </div>

          <Card>
            <CardContent className="pt-6">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 pr-4">Plant</th>
                      {calendarMonths.map((m) => (
                        <th key={m} className="text-left py-2 pr-4">{m}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((s) => (
                      <tr key={s.id} className="border-b last:border-0">
                        <td className="py-2 pr-4 font-medium">{s.name}</td>
                        {calendarMonths.map((m, idx) => {
                          const monthNum = MONTHS.indexOf(m)
                          const indoorMonth = monthIndex(s.indoorStart)
                          const outdoorMonth = monthIndex(s.outdoorStart)
                          const isIndoor = indoorMonth === monthNum
                          const isOutdoor = outdoorMonth === monthNum
                          return (
                            <td key={m} className="py-2 pr-4">
                              {isIndoor && <Badge variant="secondary" className="mr-1">Indoor</Badge>}
                              {isOutdoor && <Badge>Outdoor</Badge>}
                              {!isIndoor && !isOutdoor && idx === 1 && (
                                <span className="text-muted-foreground text-xs">No activity</span>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {!lastFrostDate && (
        <div className="text-sm text-muted-foreground">Enter your last frost date to see your schedule.</div>
      )}
    </div>
  )
}
