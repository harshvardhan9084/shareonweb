'use client'

// PAR Light Planner — estimates PAR intensity across an aquarium's depth zones
// and recommends a light schedule. All math happens locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  length: '60',
  width: '30',
  depth: '40',
  fixture: 'led',
  wattage: '30',
  efficiency: '1.2',
  plantLoad: 'medium',
}

const PLANT_HOURS = { low: 6, medium: 8, high: 10 }

function zoneColor(par: number) {
  if (par < 25) return 'bg-slate-200 text-slate-700'
  if (par < 50) return 'bg-amber-200 text-amber-800'
  if (par < 80) return 'bg-lime-200 text-lime-800'
  if (par < 120) return 'bg-green-300 text-green-900'
  return 'bg-emerald-400 text-emerald-950'
}

function zoneLabel(par: number) {
  if (par < 25) return 'Low'
  if (par < 50) return 'Low-Mid'
  if (par < 80) return 'Mid'
  if (par < 120) return 'Mid-High'
  return 'High'
}

export function AquariumLightParTool() {
  const [settings, set] = useToolSettings('aquarium-light-par', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const num = (v: string) => {
    const n = parseFloat(v)
    return Number.isFinite(n) && n > 0 ? n : null
  }

  const length = num(settings.length)
  const width = num(settings.width)
  const depth = num(settings.depth)
  const wattage = num(settings.wattage)
  const efficiency = num(settings.efficiency)

  const parZones = useMemo(() => {
    if (!length || !width || !depth || !wattage || !efficiency) return null
    const surfaceArea = length * width
    const basePar = (wattage * efficiency * 10) / surfaceArea
    const attenuation = Math.exp(-(depth / 55))
    const lowPar = basePar * attenuation * 0.35
    const midPar = basePar * attenuation * 0.65
    const highPar = basePar * attenuation
    return { low: lowPar, mid: midPar, high: highPar }
  }, [length, width, depth, wattage, efficiency])

  const schedule = useMemo(() => {
    if (!parZones) return ''
    const hours = PLANT_HOURS[settings.plantLoad as keyof typeof PLANT_HOURS] ?? 8
    const carpet = parZones.low < 25
    const dimmer = carpet ? ' · Dim to ~70% for the first 2 hours to ease in carpet plants' : ''
    return `Light schedule (${settings.plantLoad} plant load): ${hours} hours/day.\nExpected PAR: substrate ${parZones.low.toFixed(0)} µmol, mid ${parZones.mid.toFixed(0)} µmol, top ${parZones.high.toFixed(0)} µmol.${dimmer}`
  }, [parZones, settings.plantLoad])

  const run = useCallback(() => {
    if (!length || !width || !depth) {
      toast.error('Enter tank length, width, and depth.')
      return
    }
    if (!wattage || !efficiency) {
      toast.error('Enter a wattage and efficiency value.')
      return
    }
    copyWithFeedback(schedule)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [length, width, depth, wattage, efficiency, schedule])

  const zones = parZones
    ? [
        { name: 'Substrate (low)', par: parZones.low },
        { name: 'Mid-water', par: parZones.mid },
        { name: 'Surface (high)', par: parZones.high },
      ]
    : []

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All PAR estimates are computed in this tab — nothing is sent to a server." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="tank-length">Tank length (cm)</Label>
          <Input
            id="tank-length"
            type="number"
            min="1"
            value={settings.length}
            onChange={(e) => set({ length: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tank-width">Tank width (cm)</Label>
          <Input
            id="tank-width"
            type="number"
            min="1"
            value={settings.width}
            onChange={(e) => set({ width: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tank-depth">Tank depth (cm)</Label>
          <Input
            id="tank-depth"
            type="number"
            min="1"
            value={settings.depth}
            onChange={(e) => set({ depth: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="fixture-type">Fixture type</Label>
          <Select value={settings.fixture} onValueChange={(v) => set({ fixture: v })}>
            <SelectTrigger id="fixture-type" className="min-h-11 w-full">
              <SelectValue placeholder="Select fixture" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="led">LED</SelectItem>
              <SelectItem value="t5">T5</SelectItem>
              <SelectItem value="metal">Metal halide</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="wattage">Wattage (W)</Label>
          <Input
            id="wattage"
            type="number"
            min="1"
            value={settings.wattage}
            onChange={(e) => set({ wattage: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="efficiency">PAR efficiency (µmol/J)</Label>
          <Input
            id="efficiency"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.efficiency}
            onChange={(e) => set({ efficiency: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="plant-load">Plant load</Label>
        <Select value={settings.plantLoad} onValueChange={(v) => set({ plantLoad: v })}>
          <SelectTrigger id="plant-load" className="min-h-11 w-full">
            <SelectValue placeholder="Select plant load" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {zones.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-medium text-muted-foreground">Estimated PAR by zone</p>
          {zones.map((zone) => (
            <div key={zone.name} className="flex items-center gap-3">
              <div className={`w-24 rounded-md px-2 py-1 text-center text-xs font-semibold ${zoneColor(zone.par)}`}>
                {zoneLabel(zone.par)}
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-sm">
                  <span>{zone.name}</span>
                  <span className="font-mono">{zone.par.toFixed(0)} µmol</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-emerald-400"
                    style={{ width: `${Math.min(100, (zone.par / 150) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
          {parZones && parZones.low < 25 && (
            <p className="text-sm text-amber-600">
              Substrate PAR is low — consider a dimmer or raise the fixture if you plan carpet plants.
            </p>
          )}
          <p className="text-xs text-muted-foreground">PAR depends on fixture geometry, reflectors, and water clarity. This is a rough estimate.</p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          {copied ? 'Copied!' : 'Copy light schedule'}
        </Button>
      </div>

      {schedule && (
        <pre className="whitespace-pre-wrap rounded-md border bg-background p-3 text-sm">{schedule}</pre>
      )}
    </div>
  )
}
