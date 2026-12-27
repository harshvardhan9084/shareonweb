'use client'

// Detergent Dose Calculator — computes liquid or powder detergent dose based on
// water hardness, soil level, washer type, and load size. All math runs in the browser.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Copy, Info } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  hardness: 'medium',
  soil: 'normal',
  washer: 'he',
  loadKg: 5,
  manufacturerFactor: 1,
}

// Base dose per kg for liquid detergent (ml) — powder is ~1.5x by weight (g)
const BASE_LIQUID_PER_KG: Record<string, number> = { soft: 6, medium: 8, hard: 11 }
const SOIL_MULTIPLIER: Record<string, number> = { light: 0.8, normal: 1, heavy: 1.3 }
const HE_MULTIPLIER = 0.7

export function LaundryDetergentDoseCalculatorTool() {
  const [settings, set] = useToolSettings('laundry-detergent-dose-calculator', DEFAULTS)

  const dose = useMemo(() => {
    const base = BASE_LIQUID_PER_KG[settings.hardness] * settings.loadKg
    const soilAdj = base * SOIL_MULTIPLIER[settings.soil]
    const washerAdj = settings.washer === 'he' ? soilAdj * HE_MULTIPLIER : soilAdj
    const liquidMl = Math.round(washerAdj * settings.manufacturerFactor)
    const powderG = Math.round(liquidMl * 1.5)
    return { liquidMl, powderG }
  }, [settings])

  const copyResult = useCallback(async () => {
    const text = `Detergent dose: ${dose.liquidMl} ml liquid (or ${dose.powderG} g powder) for ${settings.loadKg} kg load (${settings.hardness} water, ${settings.soil} soil, ${settings.washer === 'he' ? 'HE' : 'standard'} washer).`
    const ok = await copyWithFeedback(text)
    if (ok) toast.success('Dose copied to clipboard')
  }, [dose, settings])

  const updateLoad = useCallback((v: string) => {
    const n = Number(v)
    if (Number.isNaN(n) || n <= 0) {
      toast.error('Enter a load size greater than 0.')
      return
    }
    if (n > 15) toast.error('That load is too large — check your washer capacity.')
    set({ loadKg: Math.min(n, 15) })
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen in this tab. Your settings and results never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hardness">Water hardness</Label>
          <Select value={settings.hardness} onValueChange={(v) => set({ hardness: v })}>
            <SelectTrigger id="hardness" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="soft">Soft</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="soil">Soil level</Label>
          <Select value={settings.soil} onValueChange={(v) => set({ soil: v })}>
            <SelectTrigger id="soil" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="light">Light</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="heavy">Heavy</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="washer">Washer type</Label>
          <Select value={settings.washer} onValueChange={(v) => set({ washer: v })}>
            <SelectTrigger id="washer" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="he">HE (High Efficiency)</SelectItem>
              <SelectItem value="standard">Standard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="load">Load size (kg)</Label>
          <Input
            id="load"
            type="number"
            min="0.5"
            max="15"
            step="0.5"
            value={settings.loadKg}
            onChange={(e) => updateLoad(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="factor">Manufacturer factor</Label>
        <Input
          id="factor"
          type="number"
          min="0.5"
          max="2"
          step="0.1"
          value={settings.manufacturerFactor}
          onChange={(e) => {
            const n = Number(e.target.value)
            if (!Number.isNaN(n) && n >= 0.5 && n <= 2) set({ manufacturerFactor: n })
          }}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">
          <Info className="mr-1 inline h-3 w-3" />
          1.0 = standard. Adjust if your detergent label suggests a different amount.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-background p-4">
        <p className="text-sm font-medium text-muted-foreground">Recommended dose</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <div>
            <p className="text-2xl font-bold">{dose.liquidMl} ml</p>
            <p className="text-xs text-muted-foreground">liquid detergent</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{dose.powderG} g</p>
            <p className="text-xs text-muted-foreground">powder detergent</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-amber-600">
          Overusing detergent can leave residue on clothes and in your washer. When in doubt, use less.
        </p>
      </div>

      <Button onClick={copyResult} className="min-h-11 w-full sm:w-auto">
        <Copy className="mr-2 h-4 w-4" />
        Copy dose
      </Button>
    </div>
  )
}
