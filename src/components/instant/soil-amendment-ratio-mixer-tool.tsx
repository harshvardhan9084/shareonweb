'use client'

// Soil Amendment Mixer — plan compost, perlite, or sand additions to move
// a soil from one texture class toward another. All ratios are embedded in a
// local lookup table and computed in the browser; nothing is sent anywhere.

import { useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { current: 'clay', target: 'loam', volume: '' }

// Ratios are per cubic foot of existing soil. Format:
// [from][to] = { compost, perlite, sand } in cubic feet.
const RATIOS: Record<string, { compost: number; perlite: number; sand: number }> = {
  'clay-loam': { compost: 0.15, perlite: 0.2, sand: 0.1 },
  'clay-sand': { compost: 0.1, perlite: 0.15, sand: 0.3 },
  'sand-loam': { compost: 0.2, perlite: 0.05, sand: 0 },
  'sand-clay': { compost: 0.15, perlite: 0.1, sand: 0.1 },
  'loam-clay': { compost: 0.1, perlite: 0.1, sand: 0.15 },
  'loam-sand': { compost: 0.15, perlite: 0.1, sand: 0.2 },
}

const SOIL_LABELS: Record<string, string> = {
  clay: 'Clay',
  sand: 'Sand',
  loam: 'Loam',
}

export function SoilAmendmentRatioMixerTool() {
  const [settings, set] = useToolSettings('soil-amendment-ratio-mixer', DEFAULTS)

  const volume = useMemo(() => {
    const v = parseFloat(settings.volume)
    return Number.isFinite(v) && v > 0 ? v : 1
  }, [settings.volume])

  const ratio = useMemo(() => {
    if (settings.current === settings.target) return null
    return RATIOS[`${settings.current}-${settings.target}`] ?? null
  }, [settings])

  // A plain per-render handler: the settings field is literally named
  // `current`, which the deps rules refuse as a standalone dependency, so
  // memoizing this callback cannot be expressed honestly.
  const copyPlan = () => {
    if (!ratio) {
      toast.error('Select different soil types to see a plan.')
      return
    }
    const lines = [
      `Soil amendment plan: ${SOIL_LABELS[settings.current]} → ${SOIL_LABELS[settings.target]}`,
      `Per cubic foot: compost ${ratio.compost * 100}%, perlite ${ratio.perlite * 100}%, sand ${ratio.sand * 100}%`,
      `For ${volume} cu ft: compost ${(ratio.compost * volume).toFixed(2)}, perlite ${(ratio.perlite * volume).toFixed(2)}, sand ${(ratio.sand * volume).toFixed(2)}`,
      'Mix thoroughly and water in after applying.',
    ]
    copyWithFeedback(lines.join('\n'))
  }

  if (!ratio) {
    return (
      <div className="space-y-4">
        <PrivacyStrip detail="Your soil selections and volume stay on this device — nothing is uploaded." />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="current-soil">Current soil type</Label>
            <Select value={settings.current} onValueChange={(v) => set({ current: v })}>
              <SelectTrigger id="current-soil" className="w-full min-h-11">
                <SelectValue placeholder="Choose soil" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="clay">Clay</SelectItem>
                <SelectItem value="sand">Sand</SelectItem>
                <SelectItem value="loam">Loam</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="target-soil">Target soil type</Label>
            <Select value={settings.target} onValueChange={(v) => set({ target: v })}>
              <SelectTrigger id="target-soil" className="w-full min-h-11">
                <SelectValue placeholder="Choose target" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="clay">Clay</SelectItem>
                <SelectItem value="sand">Sand</SelectItem>
                <SelectItem value="loam">Loam</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="volume">Bed volume (cubic feet, optional)</Label>
          <Input
            id="volume"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 8"
            value={settings.volume}
            onChange={(e) => set({ volume: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="rounded-md border bg-muted/40 p-4 text-sm text-muted-foreground">
          {settings.current === settings.target
            ? `Your soil is already ${SOIL_LABELS[settings.current]}. No amendment needed — you are done!`
            : 'Pick a different target soil to see a mixing plan.'}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your soil selections and volume stay on this device — nothing is uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current-soil">Current soil type</Label>
          <Select value={settings.current} onValueChange={(v) => set({ current: v })}>
            <SelectTrigger id="current-soil" className="w-full min-h-11">
              <SelectValue placeholder="Choose soil" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="clay">Clay</SelectItem>
              <SelectItem value="sand">Sand</SelectItem>
              <SelectItem value="loam">Loam</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-soil">Target soil type</Label>
          <Select value={settings.target} onValueChange={(v) => set({ target: v })}>
            <SelectTrigger id="target-soil" className="w-full min-h-11">
              <SelectValue placeholder="Choose target" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="clay">Clay</SelectItem>
              <SelectItem value="sand">Sand</SelectItem>
              <SelectItem value="loam">Loam</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="volume">Bed volume (cubic feet, optional)</Label>
        <Input
          id="volume"
          type="number"
          min="0"
          step="0.1"
          placeholder="e.g. 8"
          value={settings.volume}
          onChange={(e) => set({ volume: e.target.value })}
          className="min-h-11"
        />
      </div>
      <div className="rounded-md border p-4 space-y-3">
        <p className="font-medium">
          {SOIL_LABELS[settings.current]} → {SOIL_LABELS[settings.target]}
        </p>
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-md bg-muted p-2">
            <div className="font-semibold">Compost</div>
            <div>{(ratio.compost * 100).toFixed(0)}% / ft³</div>
            <div className="text-muted-foreground">{(ratio.compost * volume).toFixed(2)} cu ft</div>
          </div>
          <div className="rounded-md bg-muted p-2">
            <div className="font-semibold">Perlite</div>
            <div>{(ratio.perlite * 100).toFixed(0)}% / ft³</div>
            <div className="text-muted-foreground">{(ratio.perlite * volume).toFixed(2)} cu ft</div>
          </div>
          <div className="rounded-md bg-muted p-2">
            <div className="font-semibold">Sand</div>
            <div>{(ratio.sand * 100).toFixed(0)}% / ft³</div>
            <div className="text-muted-foreground">{(ratio.sand * volume).toFixed(2)} cu ft</div>
          </div>
        </div>
        <div className="rounded-md bg-muted/40 p-3 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Mixing instructions</p>
          <ul className="mt-1 list-disc pl-4 space-y-1">
            {ratio.compost > 0 && <li>Spread compost evenly over the surface first.</li>}
            {ratio.perlite > 0 && <li>Add perlite and mix it into the top 6–8 inches.</li>}
            {ratio.sand > 0 && <li>Incorporate sand gradually, blending as you go.</li>}
            <li>Water lightly after mixing to settle the amendments.</li>
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={copyPlan} className="min-h-11">Copy plan</Button>
      </div>
    </div>
  )
}
