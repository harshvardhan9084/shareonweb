'use client'

// Saltwater Mix Ratio — calculates reef salt grams and cup estimates for a target
// salinity and water volume. All math runs locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  salinityUnit: 'ppt' as 'ppt' | 'sg',
  volumeUnit: 'gallon' as 'gallon' | 'liter',
  brand: 'instant-ocean' as 'instant-ocean' | 'red-sea' | 'brightwell',
}

const BRAND_CUPS: Record<string, { gramsPerCup: number; note: string }> = {
  'instant-ocean': { gramsPerCup: 142, note: 'Instant Ocean (approx. 1 cup = 142 g)' },
  'red-sea': { gramsPerCup: 150, note: 'Red Sea Coral Pro (approx. 1 cup = 150 g)' },
  'brightwell': { gramsPerCup: 155, note: 'Brightwell Aquatics (approx. 1 cup = 155 g)' },
}

const SALT_PER_PPT = 35 // grams per liter for 35 PPT

function pptToSg(ppt: number): number {
  return 1 + (ppt / 1000) * 0.8
}

function sgToPpt(sg: number): number {
  return ((sg - 1) / 0.8) * 1000
}

export function AquariumSaltMixTool() {
  const [settings, set] = useToolSettings('aquarium-salt-mix', DEFAULTS)
  const [salinity, setSalinity] = useState('35')
  const [volume, setVolume] = useState('20')
  const [result, setResult] = useState<{ grams: number; cups: number; liters: number } | null>(null)

  const salinityError = useMemo(() => {
    const num = Number(salinity)
    if (!salinity.trim() || Number.isNaN(num)) return 'Enter a valid salinity.'
    if (settings.salinityUnit === 'ppt' && (num < 1 || num > 50)) return 'PPT must be between 1 and 50.'
    if (settings.salinityUnit === 'sg' && (num < 1.02 || num > 1.03)) return 'SG must be between 1.020 and 1.030.'
    return ''
  }, [salinity, settings.salinityUnit])

  const volumeError = useMemo(() => {
    const num = Number(volume)
    if (!volume.trim() || Number.isNaN(num)) return 'Enter a valid volume.'
    if (num <= 0) return 'Volume must be greater than zero.'
    return ''
  }, [volume])

  const canCompute = useMemo(() => !salinityError && !volumeError, [salinityError, volumeError])

  const run = useCallback(() => {
    if (!canCompute) {
      toast.error(salinityError || volumeError || 'Check your inputs.')
      return
    }

    const saltVal = Number(salinity)
    const volVal = Number(volume)
    const ppt = settings.salinityUnit === 'ppt' ? saltVal : sgToPpt(saltVal)
    const liters = settings.volumeUnit === 'liter' ? volVal : volVal * 3.78541
    const grams = liters * (SALT_PER_PPT / 35) * ppt
    const brand = BRAND_CUPS[settings.brand]
    const cups = grams / brand.gramsPerCup

    setResult({ grams, cups, liters })
    toast.success('Salt mix calculated.')
  }, [canCompute, salinityError, volumeError, salinity, volume, settings])

  const instructionBlock = useMemo(() => {
    if (!result) return ''
    const brand = BRAND_CUPS[settings.brand]
    return `Saltwater Mix Instructions\nTarget salinity: ${salinity} ${settings.salinityUnit === 'ppt' ? 'PPT' : 'SG'}\nWater volume: ${volume} ${settings.volumeUnit === 'liter' ? 'liters' : 'gallons'}\n\n1. Add ${result.grams.toFixed(0)} g (approx. ${result.cups.toFixed(1)} cups) of ${settings.brand.replace('-', ' ')} reef salt mix to ${result.liters.toFixed(1)} liters of clean RO/DI water.\n2. Stir until fully dissolved (no visible crystals).\n3. Wait 24 hours and aerate.\n4. Check pH (should be 8.1–8.4) and temperature before adding to tank.\n5. Adjust salinity as needed with small additions of salt or water.\n\nBrand note: ${brand.note}\nHydrometer note: For accurate readings, calibrate at 77°F (25°C); adjust +0.002 SG per 5°F above that.`
  }, [result, settings, salinity, volume])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="salinity">Target salinity</Label>
          <div className="flex gap-2">
            <Input
              id="salinity"
              value={salinity}
              onChange={(e) => setSalinity(e.target.value)}
              inputMode="decimal"
              className="min-h-11 flex-1"
            />
            <Select value={settings.salinityUnit} onValueChange={(v) => set({ salinityUnit: v as 'ppt' | 'sg' })}>
              <SelectTrigger id="salinity-unit" className="min-h-11 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ppt">PPT</SelectItem>
                <SelectItem value="sg">SG</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {salinityError && <p className="text-sm text-destructive">{salinityError}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="volume">Water volume</Label>
          <div className="flex gap-2">
            <Input
              id="volume"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              inputMode="decimal"
              className="min-h-11 flex-1"
            />
            <Select value={settings.volumeUnit} onValueChange={(v) => set({ volumeUnit: v as 'gallon' | 'liter' })}>
              <SelectTrigger id="volume-unit" className="min-h-11 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gallon">gal</SelectItem>
                <SelectItem value="liter">L</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {volumeError && <p className="text-sm text-destructive">{volumeError}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="brand">Salt brand</Label>
        <Select value={settings.brand} onValueChange={(v) => set({ brand: v as 'instant-ocean' | 'red-sea' | 'brightwell' })}>
          <SelectTrigger id="brand" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="instant-ocean">Instant Ocean</SelectItem>
            <SelectItem value="red-sea">Red Sea Coral Pro</SelectItem>
            <SelectItem value="brightwell">Brightwell Aquatics</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} disabled={!canCompute} className="min-h-11 w-full sm:w-auto">
        Calculate Salt
      </Button>

      {result && (
        <div className="space-y-4 rounded-md border border-border p-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Salt needed</p>
              <p className="text-2xl font-semibold">{result.grams.toFixed(0)} g</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Approx. cups</p>
              <p className="text-2xl font-semibold">{result.cups.toFixed(1)} cups</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Water volume</p>
              <p className="text-2xl font-semibold">{result.liters.toFixed(1)} L</p>
            </div>
          </div>

          <div className="rounded-md bg-muted p-3 text-sm">
            <p className="font-medium">Hydrometer note</p>
            <p className="mt-1 text-muted-foreground">
              Hydrometer readings are temperature-dependent. For best accuracy, calibrate at 77°F (25°C). For every 5°F above that, subtract 0.002 from the SG reading.
            </p>
          </div>

          <div>
            <p className="font-medium">Mixing steps</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
              <li>Dissolve salt in a clean container with RO/DI water.</li>
              <li>Wait 24 hours and aerate.</li>
              <li>Check pH (8.1–8.4) before use.</li>
            </ol>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(instructionBlock)}>
              Copy Instructions
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
