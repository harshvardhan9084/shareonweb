'use client'

// Seed Start Planner — generates a color-coded planting calendar from a last frost
// date and crop lead times. All calculations happen on-device with plain Date APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const CROPS = [
  { id: 'tomato', name: 'Tomato', lead: 56 },
  { id: 'pepper', name: 'Pepper', lead: 63 },
  { id: 'lettuce', name: 'Lettuce', lead: 28 },
  { id: 'broccoli', name: 'Broccoli', lead: 42 },
  { id: 'cabbage', name: 'Cabbage', lead: 49 },
  { id: 'eggplant', name: 'Eggplant', lead: 63 },
  { id: 'kale', name: 'Kale', lead: 35 },
  { id: 'onion', name: 'Onion', lead: 70 },
  { id: 'basil', name: 'Basil', lead: 42 },
  { id: 'zucchini', name: 'Zucchini', lead: 28 },
]

const DEFAULTS = {
  frostDate: '',
  selected: ['tomato', 'pepper', 'lettuce'] as string[],
  overrides: {} as Record<string, number>,
  hardenDays: 7,
}

function addDays(date: Date, days: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

function fmt(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function weekOf(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(d.setDate(diff))
  return monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function csvEscape(s: string) {
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

export function SeedStartingSchedulePlannerTool() {
  const [settings, set] = useToolSettings('seed-starting-schedule-planner', DEFAULTS)
  const [custom, setCustom] = useState<Record<string, string>>({})

  const toggleCrop = useCallback((id: string) => {
    set({
      selected: settings.selected.includes(id)
        ? settings.selected.filter((c) => c !== id)
        : [...settings.selected, id],
    })
  }, [settings.selected, set])

  const setOverride = useCallback((id: string, value: string) => {
    setCustom((prev) => ({ ...prev, [id]: value }))
    const num = parseInt(value, 10)
    if (!Number.isNaN(num) && num > 0 && num <= 365) {
      set({ overrides: { ...settings.overrides, [id]: num } })
    } else {
      const next = { ...settings.overrides }
      delete next[id]
      set({ overrides: next })
    }
  }, [settings.overrides, set])

  const rows = useMemo(() => {
    if (!settings.frostDate) return []
    const frost = new Date(settings.frostDate + 'T00:00:00')
    if (Number.isNaN(frost.getTime())) return []
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return settings.selected
      .map((id) => CROPS.find((c) => c.id === id))
      .filter((c): c is (typeof CROPS)[number] => c !== undefined)
      .map((crop) => {
        const lead = settings.overrides[crop.id] ?? crop.lead
        const sowIndoor = addDays(frost, -lead)
        const hardenStart = addDays(frost, -settings.hardenDays)
        const transplant = frost
        const past = transplant < today
        return { crop, lead, sowIndoor, hardenStart, transplant, past }
      })
      .sort((a, b) => a.sowIndoor.getTime() - b.sowIndoor.getTime())
  }, [settings.frostDate, settings.selected, settings.overrides, settings.hardenDays])

  const weekColors = useMemo(() => {
    if (rows.length === 0) return new Map<string, string>()
    const weeks = [...new Set(rows.map((r) => weekOf(r.sowIndoor)))]
    const palette = ['bg-blue-100', 'bg-emerald-100', 'bg-amber-100', 'bg-rose-100', 'bg-violet-100']
    const map = new Map<string, string>()
    weeks.forEach((w, i) => map.set(w, palette[i % palette.length]))
    return map
  }, [rows])

  const exportCsv = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Pick at least one crop and enter a frost date.')
      return
    }
    const header = 'Crop,Lead Days,Sow Indoor,Harden Off,Transplant,Status\n'
    const body = rows
      .map((r) =>
        [
          csvEscape(r.crop.name),
          r.lead,
          fmt(r.sowIndoor),
          fmt(r.hardenStart),
          fmt(r.transplant),
          r.past ? 'Past' : 'Upcoming',
        ].join(',')
      )
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'seed-starting-schedule.csv')
  }, [rows])

  const copySummary = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const text = rows
      .map(
        (r) =>
          `${r.crop.name}: sow ${fmt(r.sowIndoor)}, harden ${fmt(r.hardenStart)}, transplant ${fmt(r.transplant)}`
      )
      .join('\n')
    copyWithFeedback(text)
  }, [rows])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your frost date and crop choices are processed in this tab and never sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="frost-date">Last frost date</Label>
          <Input
            id="frost-date"
            type="date"
            value={settings.frostDate}
            onChange={(e) => set({ frostDate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="harden-days">Harden-off duration (days)</Label>
          <Select
            value={String(settings.hardenDays)}
            onValueChange={(v) => set({ hardenDays: parseInt(v, 10) })}
          >
            <SelectTrigger id="harden-days" className="min-h-11">
              <span>{settings.hardenDays} days</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <Label>Choose crops</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {CROPS.map((crop) => (
            <label
              key={crop.id}
              className="flex items-center gap-3 rounded-md border p-3 min-h-11 cursor-pointer hover:bg-muted"
            >
              <Checkbox
                checked={settings.selected.includes(crop.id)}
                onCheckedChange={() => toggleCrop(crop.id)}
              />
              <span className="flex-1 text-sm font-medium">{crop.name}</span>
              <span className="text-xs text-muted-foreground">{crop.lead} days</span>
              <Input
                type="number"
                min="1"
                max="365"
                placeholder="Custom"
                value={custom[crop.id] ?? ''}
                onChange={(e) => setOverride(crop.id, e.target.value)}
                className="w-20 min-h-11 text-sm"
                aria-label={`Custom lead time for ${crop.name}`}
              />
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={exportCsv} className="min-h-11" variant="outline">
          Export CSV
        </Button>
        <Button onClick={copySummary} className="min-h-11" variant="outline">
          Copy Summary
        </Button>
      </div>

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Crop</TableHead>
                <TableHead>Lead (days)</TableHead>
                <TableHead>Sow Indoor</TableHead>
                <TableHead>Harden Off</TableHead>
                <TableHead>Transplant</TableHead>
                <TableHead>Week</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow
                  key={r.crop.id}
                  className={cn(weekColors.get(weekOf(r.sowIndoor)), 'hover:bg-muted')}
                >
                  <TableCell className="font-medium">{r.crop.name}</TableCell>
                  <TableCell>{r.lead}</TableCell>
                  <TableCell>{fmt(r.sowIndoor)}</TableCell>
                  <TableCell>{fmt(r.hardenStart)}</TableCell>
                  <TableCell>{fmt(r.transplant)}</TableCell>
                  <TableCell>{weekOf(r.sowIndoor)}</TableCell>
                  <TableCell>
                    {r.past ? (
                      <Badge variant="destructive">Past</Badge>
                    ) : (
                      <Badge variant="outline">Upcoming</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {rows.length === 0 && settings.frostDate && (
        <p className="text-sm text-muted-foreground">Select at least one crop to see your schedule.</p>
      )}
    </div>
  )
}
