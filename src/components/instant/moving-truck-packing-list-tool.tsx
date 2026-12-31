'use client'

// Truck Packing List — plan a move by estimating volume per area, adding
// large items, and getting a sturdy-first loading order with a capacity check.
// All math happens locally in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Plus, Trash2, Download, Copy } from 'lucide-react'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Area {
  id: number
  name: string
  volume: string
  fragility: string
  useBags: boolean
  priority: boolean
}

interface LargeItem {
  id: number
  name: string
  volume: string
  notes: string
  priority: boolean
}

const DEFAULTS = {
  truckLength: '10',
  truckWidth: '5',
  truckHeight: '5',
  unit: 'ft',
}

const FRAGILITY_ORDER: Record<string, number> = {
  sturdy: 0,
  moderate: 1,
  fragile: 2,
  very_fragile: 3,
}

const FRAGILITY_LABELS: Record<string, string> = {
  sturdy: 'Sturdy',
  moderate: 'Moderate',
  fragile: 'Fragile',
  very_fragile: 'Very Fragile',
}

export function MovingTruckPackingListTool() {
  const [areas, setAreas] = useState<Area[]>([
    { id: 1, name: 'Kitchen', volume: '60', fragility: 'moderate', useBags: false, priority: false },
    { id: 2, name: 'Bedroom', volume: '80', fragility: 'moderate', useBags: false, priority: false },
    { id: 3, name: 'Living Room', volume: '70', fragility: 'sturdy', useBags: false, priority: false },
  ])
  const [largeItems, setLargeItems] = useState<LargeItem[]>([
    { id: 1, name: 'Sofa', volume: '45', notes: '', priority: false },
  ])
  const [settings, set] = useToolSettings('moving-truck-packing-list', DEFAULTS)
  const [nextAreaId, setNextAreaId] = useState(4)
  const [nextItemId, setNextItemId] = useState(2)

  const truckCapacity = useMemo(() => {
    const l = parseFloat(settings.truckLength) || 0
    const w = parseFloat(settings.truckWidth) || 0
    const h = parseFloat(settings.truckHeight) || 0
    return l * w * h
  }, [settings.truckLength, settings.truckWidth, settings.truckHeight])

  const volumeToFt = useCallback(
    (v: string) => {
      const n = parseFloat(v) || 0
      return settings.unit === 'm3' ? n * 35.3147 : n
    },
    [settings.unit],
  )

  const allItems = useMemo(() => {
    const areaItems = areas.map((a) => ({
      id: `area-${a.id}`,
      name: a.name.trim() || 'Unnamed area',
      volumeFt: volumeToFt(a.volume),
      fragility: a.fragility,
      priority: a.priority,
      useBags: a.useBags,
      notes: '',
      type: 'area' as const,
    }))
    const large = largeItems.map((i) => ({
      id: `large-${i.id}`,
      name: i.name.trim() || 'Unnamed item',
      volumeFt: volumeToFt(i.volume),
      fragility: 'sturdy',
      priority: i.priority,
      useBags: false,
      notes: i.notes.trim(),
      type: 'large' as const,
    }))
    return [...areaItems, ...large]
  }, [areas, largeItems, volumeToFt])

  const totalVolume = useMemo(() => allItems.reduce((s, i) => s + (i.volumeFt || 0), 0), [allItems])

  const sorted = useMemo(() => {
    return [...allItems].sort((a, b) => {
      if (a.priority !== b.priority) return a.priority ? -1 : 1
      const f = (FRAGILITY_ORDER[a.fragility] ?? 1) - (FRAGILITY_ORDER[b.fragility] ?? 1)
      if (f !== 0) return f
      return a.name.localeCompare(b.name)
    })
  }, [allItems])

  const remainingPct = truckCapacity > 0 ? Math.max(0, ((truckCapacity - totalVolume) / truckCapacity) * 100) : 0
  const overCapacity = truckCapacity > 0 && totalVolume > truckCapacity
  const lowFill = truckCapacity > 0 && !overCapacity && remainingPct < 15

  const updateArea = (id: number, patch: Partial<Area>) => {
    setAreas((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)))
  }

  const updateLarge = (id: number, patch: Partial<LargeItem>) => {
    setLargeItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))
  }

  const addArea = () => {
    setAreas((prev) => [...prev, { id: nextAreaId, name: '', volume: '', fragility: 'moderate', useBags: false, priority: false }])
    setNextAreaId((n) => n + 1)
  }

  const addLargeItem = () => {
    setLargeItems((prev) => [...prev, { id: nextItemId, name: '', volume: '', notes: '', priority: false }])
    setNextItemId((n) => n + 1)
  }

  const buildPlanText = () => {
    const lines: string[] = []
    lines.push('Truck Packing List')
    lines.push('==================')
    lines.push('')
    lines.push(`Truck capacity: ${truckCapacity.toFixed(1)} ${settings.unit === 'm3' ? 'm³' : 'ft³'}`)
    lines.push(`Total volume: ${totalVolume.toFixed(1)} ${settings.unit === 'm3' ? 'm³' : 'ft³'}`)
    lines.push(`Remaining: ${remainingPct.toFixed(1)}%`)
    lines.push('')
    if (overCapacity) lines.push('WARNING: Volume exceeds truck capacity!')
    if (lowFill) lines.push('TIP: Less than 15% of truck space remains.')
    lines.push('')
    lines.push('Loading Order (sturdy first, priority items first):')
    lines.push('-')
    sorted.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name} — ${item.volumeFt.toFixed(1)} ${settings.unit === 'm3' ? 'm³' : 'ft³'} (${FRAGILITY_LABELS[item.fragility] ?? item.fragility}${item.priority ? ', priority' : ''}${item.useBags ? ', bags' : ', boxes'}${item.notes ? ` — ${item.notes}` : ''})`)
    })
    return lines.join('\n')
  }

  const handleDownload = () => {
    const text = buildPlanText()
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'truck-packing-list.txt')
  }

  const handleCopy = async () => {
    await copyWithFeedback(buildPlanText())
  }

  const clearAll = () => {
    setAreas([])
    setLargeItems([])
    set({ truckLength: '10', truckWidth: '5', truckHeight: '5', unit: 'ft' })
    toast.success('Plan cleared.')
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab with plain browser math. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="truck-length">Truck Length</Label>
          <div className="flex gap-2">
            <Input id="truck-length" type="number" min="0" step="0.1" value={settings.truckLength} onChange={(e) => set({ truckLength: e.target.value })} className="min-h-11" />
            <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
              <SelectTrigger id="unit-select" className="w-24 min-h-11">
                <span>{settings.unit === 'm3' ? 'm³' : 'ft³'}</span>
              </SelectTrigger>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="truck-width">Truck Width</Label>
          <Input id="truck-width" type="number" min="0" step="0.1" value={settings.truckWidth} onChange={(e) => set({ truckWidth: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="truck-height">Truck Height</Label>
          <Input id="truck-height" type="number" min="0" step="0.1" value={settings.truckHeight} onChange={(e) => set({ truckHeight: e.target.value })} className="min-h-11" />
        </div>
        <div className="flex items-end">
          <TwoStepClear question="Clear all areas and items?" onErase={clearAll} />
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Areas</h3>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addArea}>
            <Plus className="mr-2 h-4 w-4" /> Add Area
          </Button>
        </div>
        {areas.length === 0 && <p className="text-sm text-muted-foreground">No areas yet. Add one to begin.</p>}
        {areas.map((a) => (
          <div key={a.id} className="rounded-md border p-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor={`area-name-${a.id}`}>Name</Label>
                <Input id={`area-name-${a.id}`} value={a.name} onChange={(e) => updateArea(a.id, { name: e.target.value })} placeholder="Kitchen" className="min-h-11" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`area-vol-${a.id}`}>Volume</Label>
                <Input id={`area-vol-${a.id}`} type="number" min="0" step="0.1" value={a.volume} onChange={(e) => updateArea(a.id, { volume: e.target.value })} placeholder="60" className="min-h-11" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`area-frag-${a.id}`}>Fragility</Label>
                <Select value={a.fragility} onValueChange={(v) => updateArea(a.id, { fragility: v })}>
                  <SelectTrigger id={`area-frag-${a.id}`} className="min-h-11">
                    <span>{FRAGILITY_LABELS[a.fragility]}</span>
                  </SelectTrigger>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Packing</Label>
                <div className="flex items-center gap-4 min-h-11">
                  <label className="flex items-center gap-2 text-sm">
                    <Switch checked={a.useBags} onCheckedChange={(v) => updateArea(a.id, { useBags: v === true })} />
                    Bags
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={a.priority} onCheckedChange={(v) => updateArea(a.id, { priority: v === true })} />
                    Priority
                  </label>
                </div>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setAreas((prev) => prev.filter((x) => x.id !== a.id))}>
              <Trash2 className="mr-2 h-4 w-4" /> Remove
            </Button>
          </div>
        ))}
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Large Items</h3>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addLargeItem}>
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Button>
        </div>
        {largeItems.length === 0 && <p className="text-sm text-muted-foreground">No large items. Add a sofa, mattress, or appliance.</p>}
        {largeItems.map((item) => (
          <div key={item.id} className="rounded-md border p-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor={`item-name-${item.id}`}>Name</Label>
                <Input id={`item-name-${item.id}`} value={item.name} onChange={(e) => updateLarge(item.id, { name: e.target.value })} placeholder="Sofa" className="min-h-11" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`item-vol-${item.id}`}>Volume</Label>
                <Input id={`item-vol-${item.id}`} type="number" min="0" step="0.1" value={item.volume} onChange={(e) => updateLarge(item.id, { volume: e.target.value })} placeholder="45" className="min-h-11" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`item-notes-${item.id}`}>Notes</Label>
                <Input id={`item-notes-${item.id}`} value={item.notes} onChange={(e) => updateLarge(item.id, { notes: e.target.value })} placeholder="Disassemble legs" className="min-h-11" />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 text-sm min-h-11">
                  <Checkbox checked={item.priority} onCheckedChange={(v) => updateLarge(item.id, { priority: v === true })} />
                  Priority
                </label>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setLargeItems((prev) => prev.filter((x) => x.id !== item.id))}>
              <Trash2 className="mr-2 h-4 w-4" /> Remove
            </Button>
          </div>
        ))}
      </div>

      <Separator />

      <div className="rounded-md border p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-sm font-medium">Plan Summary</h3>
          <Badge variant={overCapacity ? 'destructive' : 'secondary'}>{overCapacity ? 'Over Capacity' : `${remainingPct.toFixed(0)}% remaining`}</Badge>
          {lowFill && !overCapacity && <Badge variant="outline">Less than 15% remaining</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">
          Truck capacity: {truckCapacity.toFixed(1)} {settings.unit === 'm3' ? 'm³' : 'ft³'} · Total volume: {totalVolume.toFixed(1)} {settings.unit === 'm3' ? 'm³' : 'ft³'}
        </p>
        {overCapacity && (
          <p className="text-sm text-destructive">Warning: Your volume exceeds truck capacity. Consider a larger truck or removing items.</p>
        )}
        {lowFill && !overCapacity && (
          <p className="text-sm text-muted-foreground">Tip: Less than 15% of truck space remains. You may want to reduce volume.</p>
        )}
        <ol className="list-decimal pl-5 space-y-1 text-sm">
          {sorted.map((item) => (
            <li key={item.id}>
              {item.name} — {item.volumeFt.toFixed(1)} {settings.unit === 'm3' ? 'm³' : 'ft³'} · {FRAGILITY_LABELS[item.fragility] ?? item.fragility}
              {item.priority && ' · Priority'}
              {item.useBags ? ' · bags' : ' · boxes'}
              {item.notes && ` — ${item.notes}`}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button onClick={handleCopy} className="min-h-11">
            <Copy className="mr-2 h-4 w-4" /> Copy Plan
          </Button>
          <Button variant="outline" onClick={handleDownload} className="min-h-11">
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
        </div>
      </div>
    </div>
  )
}