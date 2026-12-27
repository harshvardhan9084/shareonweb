'use client'

// Restaurant Prep Timeline — backwards-plans a kitchen prep schedule from a
// service start time. All math happens in the browser; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { serviceHour: '17', serviceMinute: '00', ampm: 'PM' }

type Dish = { id: number; name: string; minutes: number }

export function RestaurantPrepTimelineTool() {
  const [dishes, setDishes] = useState<Dish[]>([])
  const [dishName, setDishName] = useState('')
  const [dishMinutes, setDishMinutes] = useState('30')
  const [settings, set] = useToolSettings('restaurant-prep-timeline', DEFAULTS)

  const addDish = useCallback(() => {
    const name = dishName.trim()
    const mins = parseInt(dishMinutes, 10)
    if (!name) {
      toast.error('Enter a dish name.')
      return
    }
    if (!mins || mins < 1) {
      toast.error('Prep time must be at least 1 minute.')
      return
    }
    setDishes((d) => [...d, { id: Date.now(), name, minutes: mins }])
    setDishName('')
    setDishMinutes('30')
  }, [dishName, dishMinutes])

  const removeDish = useCallback((id: number) => {
    setDishes((d) => d.filter((x) => x.id !== id))
  }, [])

  const serviceMinutes = useMemo(() => {
    let h = parseInt(settings.serviceHour, 10)
    const m = parseInt(settings.serviceMinute, 10)
    if (Number.isNaN(h) || Number.isNaN(m)) return 17 * 60
    h = h % 12
    if (settings.ampm === 'PM') h += 12
    return h * 60 + (m % 60)
  }, [settings.serviceHour, settings.serviceMinute, settings.ampm])

  const timeline = useMemo(() => {
    if (dishes.length === 0) return []
    const total = dishes.reduce((s, d) => s + d.minutes, 0)
    let cursor = serviceMinutes - total
    const items = dishes.map((d) => {
      const item = { ...d, start: cursor }
      cursor += d.minutes
      return item
    })
    items.sort((a, b) => a.start - b.start || b.minutes - a.minutes)
    return items
  }, [dishes, serviceMinutes])

  const fmtTime = useCallback((mins: number) => {
    const h = ((Math.floor(mins / 60) % 24) + 24) % 24
    const m = ((mins % 60) + 60) % 60
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 === 0 ? 12 : h % 12
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`
  }, [])

  const minStart = timeline.length > 0 ? Math.min(...timeline.map((t) => t.start)) : serviceMinutes
  const maxEnd = timeline.length > 0 ? Math.max(...timeline.map((t) => t.start + t.minutes)) : serviceMinutes
  const totalSpan = Math.max(maxEnd - minStart, 1)

  const exportCSV = useCallback(() => {
    if (timeline.length === 0) {
      toast.error('Add at least one dish first.')
      return
    }
    const rows = [
      ['Dish', 'Prep Minutes', 'Latest Start', 'Finish'],
      ...timeline.map((t) => [t.name, String(t.minutes), fmtTime(t.start), fmtTime(t.start + t.minutes)]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'prep-timeline.csv')
  }, [timeline, fmtTime])

  const copyChecklist = useCallback(() => {
    if (timeline.length === 0) {
      toast.error('Add at least one dish first.')
      return
    }
    const lines = timeline.map((t, i) => `${i + 1}. ${t.name} — start ${fmtTime(t.start)} (${t.minutes} min)`).join('\n')
    copyWithFeedback(lines)
  }, [timeline, fmtTime])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your menu and schedule are computed in this tab and never leave your device." />

      <div className="rounded-lg border p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="service-hour">Hour</Label>
            <Input
              id="service-hour"
              type="number"
              min={1}
              max={12}
              value={settings.serviceHour}
              onChange={(e) => set({ serviceHour: e.target.value })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="service-minute">Minute</Label>
            <Input
              id="service-minute"
              type="number"
              min={0}
              max={59}
              value={settings.serviceMinute}
              onChange={(e) => set({ serviceMinute: e.target.value })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ampm">AM/PM</Label>
            <Select value={settings.ampm} onValueChange={(v) => set({ ampm: v })}>
              <SelectTrigger id="ampm" className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="AM">AM</SelectItem>
                <SelectItem value="PM">PM</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <div className="text-sm text-muted-foreground">
              Service at <span className="font-medium text-foreground">{fmtTime(serviceMinutes)}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto]">
          <div className="space-y-2">
            <Label htmlFor="dish-name">Dish</Label>
            <Input
              id="dish-name"
              placeholder="e.g. soup, sauce, prep veg"
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addDish() }}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dish-minutes">Minutes</Label>
            <Input
              id="dish-minutes"
              type="number"
              min={1}
              value={dishMinutes}
              onChange={(e) => setDishMinutes(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="flex items-end">
            <Button onClick={addDish} className="min-h-11 w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" /> Add Dish
            </Button>
          </div>
        </div>

        {dishes.length > 0 && (
          <div className="space-y-2">
            {dishes.map((d) => (
              <div key={d.id} className="flex items-center gap-2 rounded-md border px-3 py-2">
                <span className="flex-1 text-sm">{d.name}</span>
                <span className="text-sm text-muted-foreground">{d.minutes} min</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 h-8 w-8 p-0"
                  onClick={() => removeDish(d.id)}
                  aria-label={`Remove ${d.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {timeline.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <h3 className="mb-3 text-sm font-medium">Prep Timeline</h3>
            <div className="space-y-2">
              {timeline.map((t) => {
                const leftPct = ((t.start - minStart) / totalSpan) * 100
                const widthPct = (t.minutes / totalSpan) * 100
                return (
                  <div key={t.id} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 truncate text-xs">{t.name}</span>
                    <div className="relative h-6 flex-1 rounded bg-muted">
                      <div
                        className="absolute top-0 h-full rounded bg-primary"
                        style={{ left: `${leftPct}%`, width: `${Math.max(widthPct, 2)}%` }}
                      />
                    </div>
                    <span className="w-24 shrink-0 text-right text-xs text-muted-foreground">
                      {fmtTime(t.start)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-lg border p-4">
            <h3 className="mb-2 text-sm font-medium">Suggested Order</h3>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {timeline.map((t) => (
                <li key={t.id}>
                  <span className="font-medium">{t.name}</span>{' '}
                  <span className="text-muted-foreground">— start {fmtTime(t.start)}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={exportCSV} className="min-h-11 flex-1">Export CSV</Button>
            <Button variant="outline" onClick={copyChecklist} className="min-h-11 flex-1">Copy Checklist</Button>
          </div>
        </div>
      )}
    </div>
  )
}
