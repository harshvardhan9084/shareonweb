'use client'

// Caffeine Tracker — estimates how much caffeine remains in your body from
// drinks you log, using the standard 5-hour half-life. Everything runs in
// this tab; the drink log is saved to this browser's local storage only,
// under the key kontivo-caffeine-half-life-v1.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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

const STORAGE_KEY = 'kontivo-caffeine-half-life-v1'

// Read the drink log back: every drink must carry a well-formed id, a
// caffeine amount above 0 and at most 2000 mg, and a real timestamp, or it
// is dropped; a book that is not an object with a drinks array counts as
// absent.
function loadStored(): Drink[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    if (!Array.isArray(e.drinks)) return null
    const seenIds = new Set<string>()
    const drinks: Drink[] = []
    for (const v of e.drinks) {
      if (typeof v !== 'object' || v === null || Array.isArray(v)) continue
      const r = v as Record<string, unknown>
      if (typeof r.mg !== 'number' || !Number.isFinite(r.mg) || r.mg <= 0 || r.mg > 2000) continue
      if (typeof r.time !== 'number' || !Number.isFinite(r.time) || r.time <= 0) continue
      const rawId = typeof r.id === 'string' && /^[\w-]+$/.test(r.id) ? r.id.slice(0, 64) : ''
      const id = rawId !== '' && !seenIds.has(rawId) ? rawId : crypto.randomUUID()
      seenIds.add(id)
      drinks.push({ id, mg: r.mg, time: r.time })
    }
    return drinks
  } catch {
    return null
  }
}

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
  const [loaded, setLoaded] = useState(false)
  const [mg, setMg] = useState('95')
  const [time, setTime] = useState(() => {
    const d = new Date()
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().slice(0, 16)
  })
  const [settings, set] = useToolSettings('caffeine-half-life', DEFAULTS)
  // Armed by the clear button: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty log.
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and the log is only restored
  // when the key actually holds one.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setDrinks(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ drinks }))
    } catch {
      /* storage full or blocked, the tab still works, it just won't persist */
    }
  }, [drinks, loaded])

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
    setDrinks([...drinks, drink])
    toast.success('Drink added.')
  }, [mg, time, drinks])

  const removeDrink = useCallback((id: string) => {
    setDrinks(drinks.filter((d) => d.id !== id))
  }, [drinks])

  const clearAll = useCallback(() => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked, the state still clears */
    }
    setDrinks([])
    toast.success('All drinks cleared.')
  }, [])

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
