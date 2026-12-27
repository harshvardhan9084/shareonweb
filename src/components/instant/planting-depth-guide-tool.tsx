'use client'

// Planting Depth Guide — looks up planting depth, spacing, and days to germination
// for common vegetables from a local database. Runs entirely in this tab;
// the moisture level nudges the recommended depth slightly.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Copy, Eraser } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { crop: '', moisture: 'moist' }

const CROPS = [
  { name: 'Carrot', depthMin: 0.25, depthMax: 0.5, spacing: '2–3 in apart, rows 12–18 in', days: '7–21 days' },
  { name: 'Tomato', depthMin: 0.25, depthMax: 0.5, spacing: '24–36 in apart, rows 36–48 in', days: '5–10 days' },
  { name: 'Lettuce', depthMin: 0.125, depthMax: 0.25, spacing: '8–12 in apart, rows 12–18 in', days: '7–14 days' },
  { name: 'Cucumber', depthMin: 0.5, depthMax: 1, spacing: '36–60 in apart, rows 60–72 in', days: '7–14 days' },
  { name: 'Pepper', depthMin: 0.25, depthMax: 0.5, spacing: '18–24 in apart, rows 24–36 in', days: '10–21 days' },
  { name: 'Spinach', depthMin: 0.5, depthMax: 1, spacing: '3–6 in apart, rows 12–18 in', days: '7–14 days' },
  { name: 'Radish', depthMin: 0.25, depthMax: 0.5, spacing: '1–2 in apart, rows 12 in', days: '3–10 days' },
  { name: 'Broccoli', depthMin: 0.25, depthMax: 0.5, spacing: '18–24 in apart, rows 24–36 in', days: '5–10 days' },
  { name: 'Kale', depthMin: 0.25, depthMax: 0.5, spacing: '12–18 in apart, rows 18–24 in', days: '5–10 days' },
  { name: 'Peas', depthMin: 1, depthMax: 1.5, spacing: '2–3 in apart, rows 18–24 in', days: '7–14 days' },
  { name: 'Beans', depthMin: 1, depthMax: 1.5, spacing: '4–6 in apart, rows 18–24 in', days: '7–14 days' },
  { name: 'Onion', depthMin: 0.25, depthMax: 0.5, spacing: '4–6 in apart, rows 12–18 in', days: '7–14 days' },
  { name: 'Zucchini', depthMin: 0.5, depthMax: 1, spacing: '24–36 in apart, rows 36–48 in', days: '7–14 days' },
  { name: 'Pumpkin', depthMin: 1, depthMax: 1.5, spacing: '60–96 in apart, rows 96–120 in', days: '7–14 days' },
  { name: 'Basil', depthMin: 0.125, depthMax: 0.25, spacing: '8–12 in apart, rows 12–18 in', days: '5–10 days' },
  { name: 'Parsley', depthMin: 0.25, depthMax: 0.5, spacing: '6–8 in apart, rows 12–18 in', days: '14–28 days' },
  { name: 'Cilantro', depthMin: 0.25, depthMax: 0.5, spacing: '4–6 in apart, rows 12–18 in', days: '7–21 days' },
  { name: 'Swiss Chard', depthMin: 0.5, depthMax: 1, spacing: '12–18 in apart, rows 18–24 in', days: '7–14 days' },
  { name: 'Cauliflower', depthMin: 0.25, depthMax: 0.5, spacing: '18–24 in apart, rows 24–36 in', days: '5–10 days' },
  { name: 'Beets', depthMin: 0.5, depthMax: 1, spacing: '3–4 in apart, rows 12–18 in', days: '7–14 days' },
]

const MOISTURE_ADJUST: Record<string, number> = {
  dry: -0.125,
  moist: 0,
  wet: 0.125,
}

export function PlantingDepthGuideTool() {
  const [settings, set] = useToolSettings('planting-depth-guide', DEFAULTS)
  const [crop, setCrop] = useState('')
  const [moisture, setMoisture] = useState('moist')

  const selected = useMemo(() => CROPS.find((c) => c.name === crop), [crop])

  const result = useMemo(() => {
    if (!selected) return null
    const adjust = MOISTURE_ADJUST[moisture] ?? 0
    const min = Math.max(0.125, selected.depthMin + adjust)
    const max = Math.max(0.25, selected.depthMax + adjust)
    return { ...selected, min, max }
  }, [selected, moisture])

  const copySummary = useCallback(() => {
    if (!result) return
    const text = `${result.name}: plant ${result.min}–${result.max} in deep, spacing ${result.spacing}, germination ${result.days}. Soil moisture: ${moisture}.`
    void copyWithFeedback(text)
  }, [result, moisture])

  const clear = useCallback(() => {
    setCrop('')
    setMoisture('moist')
    set({ crop: '', moisture: 'moist' })
  }, [set])

  const pickCrop = useCallback((v: string) => {
    setCrop(v)
    set({ crop: v })
    if (!v) toast.error('Pick a crop or type to search.')
  }, [set])

  const pickMoisture = useCallback((v: string) => {
    setMoisture(v)
    set({ moisture: v })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="crop-select">Crop</Label>
        <Select value={crop} onValueChange={pickCrop}>
          <SelectTrigger id="crop-select" className="min-h-11 w-full">
            <SelectValue placeholder="Search for a crop…" />
          </SelectTrigger>
          <SelectContent>
            {CROPS.map((c) => (
              <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="moisture-select">Soil moisture</Label>
        <Select value={moisture} onValueChange={pickMoisture}>
          <SelectTrigger id="moisture-select" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="dry">Dry</SelectItem>
            <SelectItem value="moist">Moist</SelectItem>
            <SelectItem value="wet">Wet</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!result && (
        <div className="rounded-md border border-border bg-background p-4 text-sm text-muted-foreground">
          Pick a crop to see its planting depth, spacing, and germination time.
        </div>
      )}

      {result && (
        <div className="space-y-3 rounded-md border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold">{result.name}</h3>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copySummary} aria-label="Copy summary">
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <TwoStepClear
                question="Clear the current selection?"
                onErase={clear}
                confirmLabel="Clear"
                keepLabel="Keep"
                trigger={<Button variant="outline" size="sm" className="min-h-11" aria-label="Clear"><Eraser className="mr-2 h-4 w-4" /> Clear</Button>}
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Depth range (inches)</p>
            <div className="relative h-10 w-full rounded-md border border-border bg-muted">
              <div
                className="absolute top-1 bottom-1 rounded-sm bg-emerald-500/40"
                style={{
                  left: `${(result.min / 2) * 100}%`,
                  width: `${((result.max - result.min) / 2) * 100}%`,
                }}
              />
              <div className="absolute top-0 bottom-0 w-px bg-foreground" style={{ left: `${(result.min / 2) * 100}%` }} />
              <div className="absolute top-0 bottom-0 w-px bg-foreground" style={{ left: `${(result.max / 2) * 100}%` }} />
              <div className="absolute top-1/2 left-2 -translate-y-1/2 text-xs text-muted-foreground">0 in</div>
              <div className="absolute top-1/2 right-2 -translate-y-1/2 text-xs text-muted-foreground">2 in</div>
            </div>
            <p className="text-sm font-medium">{result.min}–{result.max} inches deep</p>
          </div>

          <dl className="space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Spacing</dt>
              <dd className="text-right font-medium">{result.spacing}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Days to germination</dt>
              <dd className="text-right font-medium">{result.days}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Soil moisture</dt>
              <dd className="text-right font-medium">{moisture}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  )
}