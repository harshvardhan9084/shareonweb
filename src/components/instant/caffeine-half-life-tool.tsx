'use client'

// Caffeine Tracker — estimates how much caffeine remains in your body from
// drinks you log, using the standard 5-hour half-life. Everything runs in
// this tab; drinks are saved to local storage only.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Trash2, Plus } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const HALF_LIFE_HOURS = 5
const DECAY = Math.log(2) / HALF_LIFE_HOURS

const PRESETS = [
  { label: 'Espresso', mg: 63 },
  { label: 'Coffee (8oz)', mg: 95 },
  { label: 'Black tea', mg: 47 },
  { label: 'Green tea', mg: 28 },
  { label: 'Cola (12oz)', mg: 34 },
  { label: 'Energy drink', mg: 80 },
]

const DEFAULTS = { preset: 'Custom' }

interface Drink {
  id: string
  mg: number
  time: number
}

function caffeineAt(drinks: Drink[], at: number): number {
  let total = 0
  for (const d of drinks) {
    if (at < d.time) continue
    const hours = (at - d.time) / (1000 * 60 * 60)
    total += d.mg * Math.exp(-DECAY * hours)
  }
  return total
}

export function CaffeineHalfLifeTool() {
  const [drinks, setDrinks] = useState<Drink[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem('caffeine-half-life-drinks')
      if (raw) setDrinks(JSON.parse(raw) as Drink[])
    } catch {
      /* a blocked store means an empty list, never an error */
    }
  }, [])
  const [mg, setMg] = useState('95')
  const [time, setTime] = useState(() => {
    const d = new Date()
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().slice(0, 16)
  })
  const [settings, set] = useToolSettings('caffeine-half-life', DEFAULTS)

  const saveDrinks = useCallback((next: Drink[]) => {
    setDrinks(next)
    localStorage.setItem('caffeine-half-life-drinks', JSON.stringify(next))
  }, [])

  const addDrink = useCallback(() => {
    const amount = Number(mg)
    if (!amount || amount < 0 || amount > 2000) {
      toast.error('Enter a caffeine amount between 0 and 2000 mg.')
      return
    }
    const parsedTime = new Date(time).getTime()
    if (Number.isNaN(parsedTime)) {
      toast.error('Pick a valid date and time.')
      return
    }
    const drink: Drink = {
      id: crypto.randomUUID(),
      mg: amount,
      time: parsedTime,
    }
    saveDrinks([...drinks, drink])
    toast.success('Drink added.')
  }, [mg, time, drinks, saveDrinks])

  const removeDrink = useCallback((id: string) => {
    saveDrinks(drinks.filter((d) => d.id !== id))
  }, [drinks, saveDrinks])

  const clearAll = useCallback(() => {
    saveDrinks([])
    toast.success('All drinks cleared.')
  }, [saveDrinks])

  const now = useMemo(() => Date.now(), [])
  const current = useMemo(() => caffeineAt(drinks, now), [drinks, now])

  const chartPoints = useMemo(() => {
    const points: { label: string; value: number }[] = []
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    for (let i = 0; i <= 24; i += 2) {
      const t = start.getTime() + i * 3600 * 1000
      const value = caffeineAt(drinks, t)
      const d = new Date(t)
      points.push({ label: d.getHours().toString().padStart(2, '0') + ':00', value })
    }
    return points
  }, [drinks, now])

  const maxChart = Math.max(200, ...chartPoints.map((p) => p.value))

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All math and your drink log stay in this tab. Nothing is sent to any server." />

      <div className="rounded-lg border bg-card p-4">
        <p className="text-sm text-muted-foreground">Currently in your body</p>
        <p className="text-3xl font-bold">{Math.round(current)} mg</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="preset">Preset drink</Label>
          <Select value={settings.preset} onValueChange={(v) => set({ preset: v })}>
            <SelectTrigger id="preset" className="min-h-11 w-full">
              <span>{settings.preset}</span>
            </SelectTrigger>
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="mg">Caffeine (mg)</Label>
            <Input
              id="mg"
              type="number"
              min="0"
              max="2000"
              value={mg}
              onChange={(e) => setMg(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="time">When drank</Label>
            <Input
              id="time"
              type="datetime-local"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="min-h-11"
            />
          </div>
        </div>

        <Button onClick={addDrink} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add drink
        </Button>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-medium">Your drinks</h3>
          {drinks.length > 0 && (
            <Button variant="ghost" size="sm" className="min-h-11 text-destructive" onClick={clearAll}>
              <Trash2 className="mr-1 h-4 w-4" />
              Clear all
            </Button>
          )}
        </div>
        {drinks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No drinks logged yet. Add one above.</p>
        ) : (
          <ul className="space-y-2">
            {drinks.map((d) => (
              <li key={d.id} className="flex items-center justify-between rounded-md border bg-background p-3">
                <div>
                  <p className="text-sm font-medium">{d.mg} mg</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(d.time).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeDrink(d.id)} aria-label="Remove drink">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium">Caffeine level today</h3>
        <div className="rounded-md border bg-card p-4">
          <div className="flex h-32 items-end gap-1">
            {chartPoints.map((p, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-t-sm bg-primary" style={{ height: `${(p.value / maxChart) * 100}%` }} />
                <span className="text-[10px] text-muted-foreground">{p.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
