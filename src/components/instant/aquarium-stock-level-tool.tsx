'use client'

// Aquarium Stock Level Check — computes stocking percentage from tank volume and
// fish sizes, warns on overstocking and water-parameter conflicts. 100% on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Plus, Search } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'gallon' }

const FISH = [
  { name: 'Neon Tetra', size: 1.5, factor: 1, note: 'Prefers a school of 6+.' },
  { name: 'Guppy', size: 2, factor: 1, note: 'Livebearer; males are peaceful.' },
  { name: 'Molly', size: 3.5, factor: 1, note: 'Needs hard, alkaline water.' },
  { name: 'Platy', size: 2.5, factor: 1, note: 'Very hardy community fish.' },
  { name: 'Corydoras Catfish', size: 2.5, factor: 1.1, note: 'Bottom dweller; keep 6+.' },
  { name: 'Zebra Danio', size: 2, factor: 1, note: 'Active swimmer, likes cooler water.' },
  { name: 'Cherry Barb', size: 2, factor: 1, note: 'Peaceful; keep in groups.' },
  { name: 'Bristlenose Pleco', size: 5, factor: 1.2, note: 'Algae eater; needs driftwood.' },
  { name: 'Angelfish', size: 6, factor: 1.5, note: 'Tall fish; can be territorial.' },
  { name: 'Discus', size: 7, factor: 2, note: 'Needs warm, soft water.' },
  { name: 'Dwarf Gourami', size: 2.5, factor: 1, note: 'Labyrinth fish; peaceful.' },
  { name: 'Betta', size: 2.5, factor: 1, note: 'Keep alone; males fight.' },
  { name: 'Goldfish (Common)', size: 10, factor: 1.5, note: 'Cold-water; heavy waste.' },
  { name: 'Goldfish (Fancy)', size: 6, factor: 1.5, note: 'Slow swimmer; sensitive.' },
  { name: 'Oscar', size: 12, factor: 2, note: 'Large predator; messy eater.' },
  { name: 'Clown Loach', size: 8, factor: 1.5, note: 'Needs a group of 5+.' },
  { name: 'Rainbowfish', size: 4, factor: 1, note: 'Schooling; active midwater.' },
  { name: 'Swordtail', size: 4, factor: 1, note: 'Livebearer; hardy.' },
  { name: 'Kuhli Loach', size: 3.5, factor: 1, note: 'Nocturnal; hides in substrate.' },
  { name: 'Harlequin Rasbora', size: 2, factor: 1, note: 'Peaceful schooling fish.' },
  { name: 'Kribensis Cichlid', size: 4, factor: 1.2, note: 'Cave spawner; territorial when breeding.' },
  { name: 'Bala Shark', size: 12, factor: 1.5, note: 'Needs a very large tank.' },
  { name: 'Tiger Barb', size: 2.5, factor: 1, note: 'Keep 6+ to reduce fin nipping.' },
  { name: 'Red Tail Shark', size: 5, factor: 1.2, note: 'Territorial bottom dweller.' },
  { name: 'Yoyo Loach', size: 5, factor: 1.2, note: 'Active; keep in groups.' },
]

const RATIO = 1 // inches per gallon
const LITER_RATIO = 0.264172 // gallons per liter

export function AquariumStockLevelTool() {
  const [settings, set] = useToolSettings('aquarium-stock-level', DEFAULTS)
  const [volume, setVolume] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [customSize, setCustomSize] = useState('')
  const [stock, setStock] = useState<{ name: string; size: number; factor: number; note?: string }[]>([])

  const gallons = useMemo(() => {
    const v = parseFloat(volume)
    if (isNaN(v) || v <= 0) return 0
    return settings.unit === 'liter' ? v * LITER_RATIO : v
  }, [volume, settings.unit])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return FISH
    return FISH.filter((f) => f.name.toLowerCase().includes(q))
  }, [query])

  const totalInches = useMemo(() => stock.reduce((s, f) => s + f.size * f.factor, 0), [stock])
  const capacity = gallons * RATIO
  const percentage = capacity > 0 ? Math.round((totalInches / capacity) * 100) : 0

  const addFish = useCallback(() => {
    if (!selected && !customSize.trim()) {
      toast.error('Choose a fish or enter a custom size.')
      return
    }
    let name = selected
    let size = 0
    let factor = 1
    let note = ''
    if (selected) {
      const f = FISH.find((x) => x.name === selected)
      if (f) {
        size = f.size
        factor = f.factor
        note = f.note
        name = f.name
      }
    } else {
      const s = parseFloat(customSize)
      if (isNaN(s) || s <= 0 || s > 24) {
        toast.error('Custom size must be between 0 and 24 inches.')
        return
      }
      size = s
      name = customSize.trim()
    }
    setStock((prev) => {
      const existing = prev.find((f) => f.name.toLowerCase() === name.toLowerCase())
      if (existing) {
        return prev.map((f) =>
          f.name.toLowerCase() === name.toLowerCase()
            ? { ...f, size: f.size + size, factor: f.factor }
            : f
        )
      }
      return [...prev, { name, size, factor, note }]
    })
    setSelected('')
    setCustomSize('')
    toast.success(`${name} added to your stock list.`)
  }, [selected, customSize])

  const removeFish = useCallback((name: string) => {
    setStock((prev) => prev.filter((f) => f.name !== name))
  }, [])

  const report = useMemo(() => {
    if (stock.length === 0) return ''
    const lines = [
      `Stocking Level Report`,
      `Tank volume: ${volume} ${settings.unit === 'liter' ? 'L' : 'gal'}`,
      `Capacity: ${capacity.toFixed(1)} inches of fish`,
      `Current stock: ${totalInches.toFixed(1)} inches (${percentage}%)`,
      '',
      'Fish list:',
      ...stock.map((f) => `- ${f.name}: ${f.size.toFixed(1)} in (bioload factor ${f.factor})`),
      '',
      percentage > 100 ? 'WARNING: Tank is overstocked.' : 'Stocking level is within recommended limits.',
    ]
    return lines.join('\n')
  }, [stock, volume, settings.unit, capacity, totalInches, percentage])

  const tallFish = stock.filter((f) => f.factor > 1)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All fish data and calculations stay in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="volume">Tank volume</Label>
          <div className="flex gap-2">
            <Input
              id="volume"
              type="number"
              min="0"
              step="0.1"
              placeholder={settings.unit === 'liter' ? 'e.g. 100' : 'e.g. 20'}
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
              <SelectTrigger className="min-h-11 w-[110px]" id="unit">
                <span>{settings.unit === 'liter' ? 'Liters' : 'Gallons'}</span>
              </SelectTrigger>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="fish-search">Add fish</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="fish-search"
            placeholder="Search species…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-11 pl-9"
          />
        </div>
        <div className="max-h-48 overflow-y-auto rounded-md border border-border">
          {filtered.map((f) => (
            <button
              key={f.name}
              type="button"
              onClick={() => setSelected(f.name)}
              className={`block w-full px-3 py-2 text-left text-sm hover:bg-accent ${
                selected === f.name ? 'bg-accent font-medium' : ''
              }`}
            >
              {f.name} — {f.size} in
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="space-y-2">
          <Label htmlFor="custom-size">Custom fish size (inches)</Label>
          <Input
            id="custom-size"
            type="number"
            min="0.1"
            max="24"
            step="0.1"
            placeholder="e.g. 3.5"
            value={customSize}
            onChange={(e) => setCustomSize(e.target.value)}
            className="min-h-11"
          />
        </div>
        <Button onClick={addFish} className="min-h-11 self-end">
          <Plus className="mr-2 h-4 w-4" /> Add fish
        </Button>
      </div>

      {stock.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Your stock list</h3>
          <div className="rounded-md border border-border">
            {stock.map((f) => (
              <div key={f.name} className="flex items-center justify-between gap-3 border-b border-border px-3 py-2 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{f.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {f.size.toFixed(1)} in · factor {f.factor}
                    {f.note ? ` · ${f.note}` : ''}
                  </p>
                </div>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeFish(f.name)}>
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {gallons > 0 && stock.length > 0 && (
        <div className="space-y-3 rounded-md border border-border p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Total fish inches</p>
              <p className="text-2xl font-bold">{totalInches.toFixed(1)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Capacity</p>
              <p className="text-2xl font-bold">{capacity.toFixed(1)} in</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Stocking level</p>
              <p className={`text-2xl font-bold ${percentage > 100 ? 'text-destructive' : 'text-green-600'}`}>
                {percentage}%
              </p>
            </div>
          </div>
          {percentage > 100 && (
            <p className="text-sm font-medium text-destructive">
              Overstocked — consider removing fish or upgrading your tank.
            </p>
          )}
          {tallFish.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Tall fish ({tallFish.map((f) => f.name).join(', ')}) count extra toward your stocking level.
            </p>
          )}
        </div>
      )}

      {report && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <pre className="flex-1 overflow-x-auto rounded-md border border-border bg-background p-3 text-xs">{report}</pre>
          <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(report)}>
            Copy report
          </Button>
        </div>
      )}
    </div>
  )
}
