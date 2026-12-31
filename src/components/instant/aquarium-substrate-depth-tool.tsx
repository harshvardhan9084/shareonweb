'use client'

// Aquarium Substrate Depth Calculator — computes substrate volume and bag
// recommendations for an aquarium. Fully client-side, no server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  unit: 'in',
  type: 'gravel',
  depth: '2',
  planted: false,
}

const TYPES: Record<string, { label: string; density: number }> = {
  gravel: { label: 'Gravel', density: 1.5 },
  sand: { label: 'Sand', density: 1.4 },
  aquasoil: { label: 'Aquasoil', density: 0.7 },
}

const BAG_SIZES = [5, 10, 15, 20]

const PLANTED_DEPTHS: Record<string, string> = {
  '10': '1',
  '20': '1.5',
  '30': '2',
  '40': '2.5',
  '55': '3',
  '75': '3.5',
  '100': '4',
}

export function AquariumSubstrateDepthTool() {
  const [settings, set] = useToolSettings('aquarium-substrate-depth', DEFAULTS)
  const [length, setLength] = useState('30')
  const [width, setWidth] = useState('12')

  const depthInches = useMemo(() => {
    if (settings.planted) {
      const area = Number(length) * Number(width)
      const nearest = Object.keys(PLANTED_DEPTHS)
        .map(Number)
        .sort((a, b) => a - b)
        .find((g) => g >= area)
      return PLANTED_DEPTHS[String(nearest ?? 100)]
    }
    return settings.depth
  }, [settings.planted, settings.depth, length, width])

  const result = useMemo(() => {
    const l = parseFloat(length)
    const w = parseFloat(width)
    const d = parseFloat(depthInches)
    if (!Number.isFinite(l) || !Number.isFinite(w) || !Number.isFinite(d) || l <= 0 || w <= 0 || d <= 0) return null
    const lIn = settings.unit === 'cm' ? l / 2.54 : l
    const wIn = settings.unit === 'cm' ? w / 2.54 : w
    const volumeIn3 = lIn * wIn * d
    const liters = (volumeIn3 * 16.3871) / 1000
    const density = TYPES[settings.type].density
    const pounds = (volumeIn3 / 231) * 12.4 * density
    const kg = pounds * 0.4536
    const bags = BAG_SIZES.map((size) => ({
      size,
      count: Math.max(1, Math.ceil(pounds / size)),
    }))
    return { liters, pounds, kg, bags }
  }, [length, width, depthInches, settings.unit, settings.type])

  const shoppingList = useMemo(() => {
    if (!result) return ''
    const lines = [`${TYPES[settings.type].label} — ${depthInches} in deep`]
    lines.push(`Volume: ${result.liters.toFixed(1)} L`)
    lines.push(`Weight: ${result.pounds.toFixed(1)} lb (${result.kg.toFixed(1)} kg)`)
    result.bags.forEach(({ size, count }) => {
      lines.push(`${count} × ${size} lb bag${count > 1 ? 's' : ''}`)
    })
    return lines.join('\n')
  }, [result, settings.type, depthInches])

  const copyList = useCallback(() => {
    if (!shoppingList) {
      toast.error('Enter valid tank dimensions first.')
      return
    }
    copyWithFeedback(shoppingList)
  }, [shoppingList])

  const maxDepth = settings.planted ? 4 : 4

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All math happens in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="length">Tank length</Label>
          <div className="flex gap-2">
            <Input
              id="length"
              type="number"
              min="0"
              step="0.1"
              value={length}
              onChange={(e) => setLength(e.target.value)}
              className="min-h-11"
            />
            <Select
              value={settings.unit}
              onValueChange={(v) => set({ unit: v })}
            >
              <SelectTrigger className="w-20 min-h-11" aria-label="Unit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in">in</SelectItem>
                <SelectItem value="cm">cm</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="width">Tank width</Label>
          <Input
            id="width"
            type="number"
            min="0"
            step="0.1"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="type">Substrate type</Label>
          <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
            <SelectTrigger id="type" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TYPES).map(([key, { label }]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="depth">Desired depth (in)</Label>
          <Input
            id="depth"
            type="number"
            min="0.5"
            max={maxDepth}
            step="0.5"
            value={settings.planted ? depthInches : settings.depth}
            disabled={settings.planted}
            onChange={(e) => set({ depth: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          id="planted"
          type="checkbox"
          checked={settings.planted}
          onChange={(e) => set({ planted: e.target.checked })}
          className="h-4 w-4"
        />
        <Label htmlFor="planted" className="text-sm">Planted tank (auto depth)</Label>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4">
            <div className="flex items-end gap-1">
              <div
                className="w-full rounded-sm"
                style={{
                  height: `${Math.min(40, Number(depthInches) * 10)}px`,
                  backgroundColor: TYPES[settings.type].label === 'Aquasoil' ? '#6b4f3a' : TYPES[settings.type].label === 'Sand' ? '#e8d9a8' : '#9b8a6b',
                }}
                aria-label={`Depth visual: ${depthInches} inches`}
              />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {depthInches} in depth
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Volume</p>
              <p className="text-lg font-semibold">{result.liters.toFixed(1)} L</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Weight</p>
              <p className="text-lg font-semibold">
                {result.pounds.toFixed(1)} lb / {result.kg.toFixed(1)} kg
              </p>
            </div>
          </div>

          <div className="rounded-md border p-3">
            <p className="text-xs text-muted-foreground mb-2">Bag recommendations</p>
            <div className="space-y-1">
              {result.bags.map(({ size, count }) => (
                <p key={size} className="text-sm">
                  {count} × {size} lb bag{count > 1 ? 's' : ''}
                </p>
              ))}
            </div>
          </div>

          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={copyList}>
            Copy shopping list
          </Button>
        </div>
      )}
    </div>
  )
}
