'use client'

// Route Mileage Mapper — plan a road trip with stops, distances, drive time,
// and fuel cost. Everything runs on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { Trash2, Plus } from 'lucide-react'

const DEFAULTS = { speed: 60, mpg: 30, price: 3.5 }

interface Leg { from: string; to: string; miles: string }

export function RoadTripMileageMapperTool() {
  const [legs, setLegs] = useState<Leg[]>([{ from: '', to: '', miles: '' }])
  const [settings, set] = useToolSettings('road-trip-mileage-mapper', DEFAULTS)

  const parsed = useMemo(() => {
    const items = legs.map((leg) => ({
      from: leg.from.trim(),
      to: leg.to.trim(),
      miles: parseFloat(leg.miles),
    }))
    const complete = items.filter((l) => l.from && l.to && !Number.isNaN(l.miles) && l.miles >= 0)
    const missing = items.filter((l) => l.from || l.to).filter((l) => !l.from || !l.to || Number.isNaN(l.miles))
    const total = complete.reduce((s, l) => s + l.miles, 0)
    const hours = total / Math.max(settings.speed, 1)
    const cost = (total / Math.max(settings.mpg, 1)) * settings.price
    return { complete, missing, total, hours, cost }
  }, [legs, settings])

  const updateLeg = useCallback((i: number, patch: Partial<Leg>) => {
    setLegs((prev) => prev.map((leg, idx) => (idx === i ? { ...leg, ...patch } : leg)))
  }, [])

  const addLeg = useCallback(() => {
    setLegs((prev) => [...prev, { from: '', to: '', miles: '' }])
  }, [])

  const removeLeg = useCallback((i: number) => {
    setLegs((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev))
  }, [])

  const exportCsv = useCallback(() => {
    if (parsed.complete.length === 0) {
      toast.error('Add at least one complete leg with distance.')
      return
    }
    const header = 'From,To,Miles,Cumulative Miles,Drive Hours,Fuel Cost'
    let cumulative = 0
    const rows = parsed.complete.map((leg) => {
      cumulative += leg.miles
      const hours = leg.miles / Math.max(settings.speed, 1)
      const cost = (leg.miles / Math.max(settings.mpg, 1)) * settings.price
      return `${leg.from},${leg.to},${leg.miles.toFixed(1)},${cumulative.toFixed(1)},${hours.toFixed(2)},$${cost.toFixed(2)}`
    })
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('route-mileage.csv'))
    toast.success('CSV downloaded.')
  }, [parsed, settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your route and settings stay in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <Label>Route Legs</Label>
        {legs.map((leg, i) => (
          <div key={i} className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_80px_44px]">
            <Input
              placeholder="From (e.g. San Francisco)"
              value={leg.from}
              onChange={(e) => updateLeg(i, { from: e.target.value })}
              className="min-h-11"
              aria-label={`Leg ${i + 1} start`}
            />
            <Input
              placeholder="To (e.g. Los Angeles)"
              value={leg.to}
              onChange={(e) => updateLeg(i, { to: e.target.value })}
              className="min-h-11"
              aria-label={`Leg ${i + 1} end`}
            />
            <Input
              placeholder="Miles"
              type="number"
              min="0"
              step="0.1"
              value={leg.miles}
              onChange={(e) => updateLeg(i, { miles: e.target.value })}
              className="min-h-11"
              aria-label={`Leg ${i + 1} distance in miles`}
            />
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeLeg(i)}
              disabled={legs.length === 1}
              aria-label={`Remove leg ${i + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {parsed.missing.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {parsed.missing.length} leg{parsed.missing.length > 1 ? 's' : ''} need a distance — fill it in to include it.
          </p>
        )}
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={addLeg}>
          <Plus className="mr-2 h-4 w-4" /> Add Leg
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="speed">Average Speed (mph)</Label>
          <Input id="speed" type="number" min="5" max="120" value={settings.speed} onChange={(e) => set({ speed: parseFloat(e.target.value) || 0 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mpg">Vehicle MPG</Label>
          <Input id="mpg" type="number" min="1" max="150" value={settings.mpg} onChange={(e) => set({ mpg: parseFloat(e.target.value) || 0 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Gas Price ($/gal)</Label>
          <Input id="price" type="number" min="0" step="0.1" value={settings.price} onChange={(e) => set({ price: parseFloat(e.target.value) || 0 })} className="min-h-11" />
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <h3 className="font-semibold">Route Summary</h3>
        <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-sm text-muted-foreground">Total Miles</p>
            <p className="text-2xl font-bold">{parsed.total.toFixed(1)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Drive Time</p>
            <p className="text-2xl font-bold">{parsed.hours.toFixed(1)}h</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Fuel Cost</p>
            <p className="text-2xl font-bold">${parsed.cost.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Stops</p>
            <p className="text-2xl font-bold">{parsed.complete.length}</p>
          </div>
        </div>
      </div>

      {parsed.complete.length > 0 && (
        <div className="rounded-lg border bg-card p-4">
          <h3 className="font-semibold">Route Diagram</h3>
          <div className="mt-4 space-y-2">
            {parsed.complete.map((leg, i) => {
              const cum = parsed.complete.slice(0, i + 1).reduce((s, l) => s + l.miles, 0)
              const pct = parsed.total > 0 ? Math.min(100, (cum / parsed.total) * 100) : 0
              return (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-32 truncate text-sm font-medium">{leg.from}</span>
                  <div className="h-2 flex-1 rounded-full bg-muted">
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-32 truncate text-right text-sm text-muted-foreground">{leg.to}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={exportCsv} className="min-h-11 w-full sm:w-auto">Export CSV</Button>
        <TwoStepClear question="Erase all route legs?" onErase={() => setLegs([{ from: '', to: '', miles: '' }])} />
      </div>
    </div>
  )
}